import Agency from '../models/Agency.js';
import User from '../models/User.js';
import Candidate from '../models/Candidate.js';
import { ROLES } from '../config/constants.js';
import { AppError, asyncHandler, normalizeEmail } from '../utils/helpers.js';
import { generateAgencyCode } from '../utils/idGenerator.js';
import { logAudit } from '../services/auditService.js';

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

  // Aggregate candidate placement metrics per agency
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

  if (!name || !contactPerson || !email || !phone || !password) {
    throw new AppError('Agency name, contact person, email, phone, and login password are required.', 400);
  }

  const normEmail = normalizeEmail(email);
  const existingUser = await User.findOne({ email: normEmail });
  if (existingUser) {
    throw new AppError('A portal user with this email address already exists.', 409);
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
    status: 'Active',
    allowSalaryDocumentView: Boolean(allowSalaryDocumentView),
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
    details: { agencyCode, name: agency.name, email: normEmail },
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
    'allowSalaryDocumentView',
    'notes',
  ];

  for (const f of fields) {
    if (req.body[f] !== undefined) agency[f] = req.body[f];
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
    details: { status: agency.status, allowSalaryDocumentView: agency.allowSalaryDocumentView },
  });

  res.json({ success: true, message: 'Agency updated successfully.', data: agency });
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
