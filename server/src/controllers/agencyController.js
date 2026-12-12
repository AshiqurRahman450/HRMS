import fs from 'fs';
import path from 'path';
import Agency from '../models/Agency.js';
import User from '../models/User.js';
import Candidate from '../models/Candidate.js';
import { ROLES } from '../config/constants.js';
import { AppError, asyncHandler, normalizeEmail } from '../utils/helpers.js';
import { generateAgencyCode } from '../utils/idGenerator.js';
import { finalizeUploadedFile, UPLOADS_ROOT } from '../services/storageService.js';
import { logAudit } from '../services/auditService.js';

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
      },
    },
  ]);

  const statMap = new Map(stats.map((s) => [String(s._id), s]));

  const data = agencies.map((a) => {
    const obj = a.toObject();
    obj.metrics = statMap.get(String(a._id)) || { submitted: 0, shortlisted: 0, selected: 0, joined: 0 };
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
  const agency = await Agency.findById(req.user.agencyRef?._id || req.user.agencyRef);
  if (!agency) throw new AppError('Agency profile not found.', 404);

  const placements = await Candidate.find({
    agencyRef: agency._id,
    currentStage: { $in: ['Selected', 'Offer Letter Generated', 'Offer Accepted', 'Joining Pending', 'Joined', 'Onboarding Completed'] },
  })
    .sort({ updatedAt: -1 })
    .select('candidateId name applyingPosition department currentStage joiningDate joiningStatus actualJoinedAt applicationDate');

  res.json({ success: true, data: { agency, placements } });
});
