import fs from 'fs';
import path from 'path';
import Agency from '../models/Agency.js';
import User from '../models/User.js';
import Candidate from '../models/Candidate.js';
import { ROLES } from '../config/constants.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler, normalizeEmail } from '../utils/helpers.js';
import { generateAgencyCode } from '../utils/idGenerator.js';
import { finalizeUploadedFile, UPLOADS_ROOT } from '../services/storageService.js';
import { sendEmail } from '../services/emailService.js';
import { logAudit } from '../services/auditService.js';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br/>');
}

function generateFriendlyAgencyPassword(agencyName = 'Agency') {
  const letters = String(agencyName).replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase() || 'AGCY';
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `Alpha@${letters}${rand}`;
}

function parseBool(val) {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') return val.toLowerCase() === 'true';
  return Boolean(val);
}

export const listAgencies = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.status = status;
  if (search && search.trim()) {
    const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { agencyCode: rx }, { contactPerson: rx }, { email: rx }];
  }

  const agencies = await Agency.find(filter)
    .sort({ createdAt: -1 })
    .populate('userRef', 'email isActive lastLoginAt');

  const stats = await Candidate.aggregate([
    { $match: { source: 'Agency', agencyRef: { $ne: null } } },
    {
      $group: {
        _id: '$agencyRef',
        submitted: { $sum: 1 },
        inProgress: {
          $sum: {
            $cond: [
              {
                $in: [
                  '$currentStage',
                  [
                    'New Application',
                    'Screening',
                    'Shortlisted',
                    'Interview Scheduled',
                    'Technical Interview',
                    'HR Interview',
                    'Management Interview',
                    'Selected',
                    'Offer Letter Generated',
                    'Offer Accepted',
                    'Joining Pending',
                  ],
                ],
              },
              1,
              0,
            ],
          },
        },
        shortlisted: {
          $sum: {
            $cond: [
              {
                $in: [
                  '$currentStage',
                  [
                    'Shortlisted',
                    'Interview Scheduled',
                    'Technical Interview',
                    'HR Interview',
                    'Management Interview',
                    'Selected',
                    'Offer Letter Generated',
                    'Offer Accepted',
                    'Joining Pending',
                    'Joined',
                    'Onboarding Completed',
                  ],
                ],
              },
              1,
              0,
            ],
          },
        },
        selected: {
          $sum: {
            $cond: [
              {
                $in: [
                  '$currentStage',
                  ['Selected', 'Offer Letter Generated', 'Offer Accepted', 'Joining Pending', 'Joined', 'Onboarding Completed'],
                ],
              },
              1,
              0,
            ],
          },
        },
        joined: {
          $sum: { $cond: [{ $in: ['$currentStage', ['Joined', 'Onboarding Completed']] }, 1, 0] },
        },
        rejected: {
          $sum: { $cond: [{ $eq: ['$currentStage', 'Rejected'] }, 1, 0] },
        },
      },
    },
  ]);

  const statMap = new Map(stats.map((s) => [String(s._id), s]));

  const data = agencies.map((a) => {
    const obj = a.toObject();
    obj.metrics = statMap.get(String(a._id)) || {
      submitted: 0,
      inProgress: 0,
      shortlisted: 0,
      selected: 0,
      joined: 0,
      rejected: 0,
    };
    return obj;
  });

  res.json({ success: true, data });
});

export const createAgency = asyncHandler(async (req, res) => {
  const {
    name,
    contactPerson,
    email,
    phone,
    address = '',
    city = '',
    gstNumber = '',
    commissionTerms = '',
    password,
    allowSalaryDocumentView = false,
  } = req.body;

  const cleanupUploadedTemp = () => {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch {}
    }
  };

  if (!name || !contactPerson || !email || !phone || !password) {
    cleanupUploadedTemp();
    throw new AppError('Agency name, contact person, email, phone, and login password are required.', 400);
  }

  const normEmail = normalizeEmail(email);
  const existingUser = await User.findOne({ email: normEmail });
  if (existingUser) {
    cleanupUploadedTemp();
    throw new AppError('A portal user with this email address already exists.', 409);
  }

  let termsDocument = {};
  if (req.file) {
    const uploaded = await finalizeUploadedFile(req.file, 'agencies');
    termsDocument = {
      ...uploaded,
      uploadedAt: new Date(),
    };
  }

  const agencyCode = await generateAgencyCode();

  const agencyUser = await User.create({
    name: contactPerson.trim(),
    email: normEmail,
    passwordHash: await User.hashPassword(password),
    role: ROLES.AGENCY,
    phone: phone.trim(),
    designation: 'Recruitment Partner',
    department: 'Agency Partner',
    isActive: true,
    isActivated: true,
  });

  const agency = await Agency.create({
    agencyCode,
    name: name.trim(),
    contactPerson: contactPerson.trim(),
    email: normEmail,
    phone: phone.trim(),
    address,
    city,
    gstNumber,
    commissionTerms: commissionTerms || 'Standard 8.33% of Annual CTC post 90 days retention',
    termsDocument,
    status: 'Active',
    allowSalaryDocumentView: parseBool(allowSalaryDocumentView),
    portalCredentials: {
      loginEmail: normEmail,
      shareablePassword: password,
      passwordUpdatedAt: new Date(),
    },
    userRef: agencyUser._id,
    createdBy: req.user._id,
  });

  agencyUser.agencyRef = agency._id;
  await agencyUser.save();

  await logAudit({
    req,
    action: 'CREATE_AGENCY',
    resourceType: 'Agency',
    resourceId: agency._id,
    details: { agencyCode, name: agency.name, email: normEmail, hasTermsPdf: Boolean(termsDocument.url) },
  });

  res.status(201).json({
    success: true,
    message: `Recruitment agency ${agency.name} (${agencyCode}) created with Agency Portal credentials.`,
    data: agency,
  });
});

export const updateAgency = asyncHandler(async (req, res) => {
  const agency = await Agency.findById(req.params.id);
  if (!agency) throw new AppError('Agency not found.', 404);

  const fields = [
    'name',
    'contactPerson',
    'phone',
    'address',
    'city',
    'gstNumber',
    'commissionTerms',
    'status',
    'notes',
  ];

  for (const f of fields) {
    if (req.body[f] !== undefined) agency[f] = req.body[f];
  }
  if (req.body.allowSalaryDocumentView !== undefined) {
    agency.allowSalaryDocumentView = parseBool(req.body.allowSalaryDocumentView);
  }
  if (req.file) {
    const uploaded = await finalizeUploadedFile(req.file, 'agencies');
    agency.termsDocument = {
      ...uploaded,
      uploadedAt: new Date(),
    };
  }
  await agency.save();

  if (agency.userRef) {
    await User.findByIdAndUpdate(agency.userRef, {
      name: agency.contactPerson,
      phone: agency.phone,
      isActive: agency.status === 'Active',
    });
  }

  await logAudit({
    req,
    action: 'UPDATE_AGENCY',
    resourceType: 'Agency',
    resourceId: agency._id,
    details: {
      status: agency.status,
      allowSalaryDocumentView: agency.allowSalaryDocumentView,
      updatedTermsPdf: Boolean(req.file),
    },
  });

  res.json({ success: true, message: 'Agency updated successfully.', data: agency });
});

export const getAgencyTermsPdf = asyncHandler(async (req, res) => {
  const agency = await Agency.findById(req.params.id);
  if (!agency) throw new AppError('Agency not found.', 404);

  if (req.user.role === ROLES.AGENCY && String(agency._id) !== String(req.user.agencyRef?._id || req.user.agencyRef)) {
    throw new AppError('Forbidden: You can only view your own agency agreement.', 403);
  }

  const doc = agency.termsDocument;
  if (!doc?.url) {
    throw new AppError('No Terms & Conditions PDF has been uploaded for this agency.', 404);
  }

  if (doc.storageProvider === 'cloudinary' && /^https?:\/\//i.test(doc.url)) {
    return res.redirect(doc.url);
  }

  let absPath = doc.filePath;
  if (!absPath || !fs.existsSync(absPath)) {
    const rel = doc.url.replace(/^\/uploads\//, '');
    absPath = path.join(UPLOADS_ROOT, rel);
  }
  if (!fs.existsSync(absPath)) {
    throw new AppError('Uploaded Terms & Conditions PDF file could not be found on server.', 404);
  }

  const safeName = (doc.originalName || `${agency.agencyCode}_Terms_And_Conditions.pdf`).replace(/[^a-zA-Z0-9._-]/g, '_');
  res.removeHeader('X-Frame-Options');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${req.query.download === 'true' ? 'attachment' : 'inline'}; filename="${safeName}"`
  );
  fs.createReadStream(absPath).pipe(res);
});

export const getMyAgencyProfile = asyncHandler(async (req, res) => {
  const agency = await Agency.findById(req.user.agencyRef?._id || req.user.agencyRef).select('-portalCredentials');
  if (!agency) throw new AppError('Agency profile not found.', 404);

  const placements = await Candidate.find({
    agencyRef: agency._id,
    currentStage: { $in: ['Selected', 'Offer Letter Generated', 'Offer Accepted', 'Joining Pending', 'Joined', 'Onboarding Completed'] },
  })
    .sort({ updatedAt: -1 })
    .select('candidateId name applyingPosition department currentStage joiningDate joiningStatus actualJoinedAt applicationDate');

  res.json({ success: true, data: { agency, placements } });
});

// POST /api/agencies/:id/reset-password  (HR sets or regenerates Agency Portal password for sharing)
export const resetAgencyPassword = asyncHandler(async (req, res) => {
  const agency = await Agency.findById(req.params.id);
  if (!agency) throw new AppError('Agency not found.', 404);

  const requestedPwd = String(req.body.newPassword || '').trim();
  if (requestedPwd && requestedPwd.length < 6) {
    throw new AppError('Password must be at least 6 characters long.', 400);
  }
  const finalPassword = requestedPwd || generateFriendlyAgencyPassword(agency.name);
  const passwordHash = await User.hashPassword(finalPassword);

  let agencyUser = agency.userRef ? await User.findById(agency.userRef) : null;
  if (!agencyUser) {
    agencyUser = await User.findOne({ email: agency.email });
  }

  if (agencyUser) {
    agencyUser.passwordHash = passwordHash;
    agencyUser.role = ROLES.AGENCY;
    agencyUser.agencyRef = agency._id;
    agencyUser.isActive = agency.status === 'Active';
    agencyUser.isActivated = true;
    await agencyUser.save();
  } else {
    agencyUser = await User.create({
      name: agency.contactPerson || agency.name,
      email: agency.email,
      passwordHash,
      role: ROLES.AGENCY,
      phone: agency.phone,
      designation: 'Recruitment Partner',
      department: 'Agency Partner',
      isActive: agency.status === 'Active',
      isActivated: true,
      agencyRef: agency._id,
    });
  }

  agency.userRef = agencyUser._id;
  agency.portalCredentials = {
    ...(agency.portalCredentials?.toObject ? agency.portalCredentials.toObject() : agency.portalCredentials || {}),
    loginEmail: agencyUser.email,
    shareablePassword: finalPassword,
    passwordUpdatedAt: new Date(),
  };
  await agency.save();

  await logAudit({
    req,
    action: 'RESET_AGENCY_PASSWORD',
    resourceType: 'Agency',
    resourceId: agency._id,
    details: { agencyCode: agency.agencyCode, name: agency.name, loginEmail: agencyUser.email },
  });

  res.json({
    success: true,
    message: `Portal password updated for ${agency.name}. You can now share the credentials directly.`,
    data: {
      loginEmail: agencyUser.email,
      shareablePassword: finalPassword,
      passwordUpdatedAt: agency.portalCredentials.passwordUpdatedAt,
    },
  });
});

// POST /api/agencies/:id/share-credentials  (HR emails Agency Portal Login directly to the agency)
export const shareAgencyCredentials = asyncHandler(async (req, res) => {
  const agency = await Agency.findById(req.params.id);
  if (!agency) throw new AppError('Agency not found.', 404);

  const recipientEmail = normalizeEmail(req.body.recipientEmail || agency.email);
  if (!recipientEmail) {
    throw new AppError('Please provide a recipient email address to send the login credentials.', 400);
  }

  const customNote = String(req.body.customNote || '').trim();
  const configuredOrigin = String(req.body.portalOrigin || env.CLIENT_URL || '').replace(/\/+$/, '');
  const portalBaseUrl =
    configuredOrigin && !/^https?:\/\/(localhost|127\.0\.0\.1)/i.test(configuredOrigin)
      ? configuredOrigin
      : 'https://hrms.alphaelevators.io';
  const loginUrl = `${portalBaseUrl}/login/agency`;

  // Ensure a shareable password exists (if an old seeded agency doesn't have one yet, generate & apply it)
  let loginEmail = agency.portalCredentials?.loginEmail || agency.email;
  let shareablePassword = agency.portalCredentials?.shareablePassword || '';
  if (!shareablePassword) {
    shareablePassword = generateFriendlyAgencyPassword(agency.name);
    const passwordHash = await User.hashPassword(shareablePassword);
    if (agency.userRef) {
      await User.findByIdAndUpdate(agency.userRef, { passwordHash, isActive: true, isActivated: true });
    }
    agency.portalCredentials = {
      ...(agency.portalCredentials?.toObject ? agency.portalCredentials.toObject() : agency.portalCredentials || {}),
      loginEmail,
      shareablePassword,
      passwordUpdatedAt: new Date(),
    };
  }

  const candidateCount = await Candidate.countDocuments({ agencyRef: agency._id, source: 'Agency' });

  const emailLog = await sendEmail({
    to: recipientEmail,
    subject: `Alpha Elevators Agency Portal Login — ${agency.name} (${agency.agencyCode})`,
    templateKey: 'agency_portal_credentials',
    htmlBody: `
      <p>Dear <strong>${escapeHtml(agency.contactPerson || agency.name)}</strong>,</p>
      <p>Your dedicated <strong>Alpha Elevators Recruitment Agency Portal</strong> account is active. Use the credentials below to track live stages &amp; feedback for your <strong>${candidateCount}</strong> submitted candidate(s) and submit new profiles:</p>
      <div style="background:#f8fafc; border:1px solid #cbd5e1; border-left:4px solid #00B4BD; border-radius:8px; padding:16px 18px; margin:16px 0;">
        <p style="margin:0 0 8px;"><strong>Agency Name:</strong> ${escapeHtml(agency.name)} (${escapeHtml(agency.agencyCode)})</p>
        <p style="margin:0 0 8px;"><strong>Agency Portal Login URL:</strong> <a href="${escapeHtml(loginUrl)}" style="color:#0F2942; font-weight:bold;">${escapeHtml(loginUrl)}</a></p>
        <p style="margin:0 0 8px;"><strong>Login Email:</strong> <code>${escapeHtml(loginEmail)}</code></p>
        <p style="margin:0;"><strong>Password:</strong> <code>${escapeHtml(shareablePassword)}</code></p>
      </div>
      ${customNote ? `<p style="background:#eff6ff; padding:12px 14px; border-radius:6px; border:1px solid #bfdbfe;"><strong>Note from HR:</strong><br/>${escapeHtml(customNote)}</p>` : ''}
      <p style="font-size:12px; color:#475569;"><em>Security Note: Your portal view is strictly restricted to candidates submitted by ${escapeHtml(agency.name)}. You may update your password anytime after logging in.</em></p>
      <p>Warm regards,<br/><strong>${escapeHtml(req.user.name)}</strong><br/>Human Resources — Alpha Elevators</p>
    `,
    triggeredBy: req.user._id,
  });

  agency.portalCredentials = {
    ...(agency.portalCredentials?.toObject ? agency.portalCredentials.toObject() : agency.portalCredentials || {}),
    loginEmail,
    shareablePassword,
    lastSharedAt: new Date(),
    lastSharedTo: recipientEmail,
  };
  await agency.save();

  await logAudit({
    req,
    action: 'SHARE_AGENCY_CREDENTIALS',
    resourceType: 'Agency',
    resourceId: agency._id,
    details: { agencyCode: agency.agencyCode, recipientEmail, emailStatus: emailLog?.status },
  });

  res.json({
    success: true,
    message: `Agency login credentials sent to ${recipientEmail} (Status: ${emailLog?.status || 'Sent'}).`,
    data: {
      loginUrl,
      loginEmail,
      shareablePassword,
      lastSharedAt: agency.portalCredentials.lastSharedAt,
      lastSharedTo: recipientEmail,
      emailStatus: emailLog?.status || 'Sent',
    },
  });
});
