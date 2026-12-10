import crypto from 'crypto';
import Employee from '../models/Employee.js';
import User from '../models/User.js';
import { ROLES } from '../config/constants.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler, buildPagination, normalizeEmail } from '../utils/helpers.js';
import { generateEmployeeId } from '../utils/idGenerator.js';
import { sendTemplatedEmail } from '../services/emailService.js';
import { logAudit } from '../services/auditService.js';

export const listEmployees = asyncHandler(async (req, res) => {
  const { page, limit, skip } = buildPagination(req.query);
  const { search, department, status } = req.query;

  const filter = {};
  if (department && department !== 'all') filter.department = department;
  if (status && status !== 'all') filter.status = status;
  if (search && search.trim()) {
    const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { fullName: rx },
      { employeeId: rx },
      { candidateIdRef: rx },
      { email: rx },
      { designation: rx },
    ];
  }

  const [employees, total] = await Promise.all([
    Employee.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('onboardingApprovedBy', 'name email')
      .populate('userRef', 'email isActive isActivated lastLoginAt'),
    Employee.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: employees,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  });
});

export const getEmployeeById = asyncHandler(async (req, res) => {
  const employee = await Employee.findById(req.params.id)
    .populate('candidateRef', 'candidateId source agencyName referredByName applicationDate')
    .populate('onboardingApprovedBy', 'name email')
    .populate('userRef', 'email isActive isActivated lastLoginAt');

  if (!employee) throw new AppError('Employee not found.', 404);
  res.json({ success: true, data: employee });
});

export const getMyEmployeeProfile = asyncHandler(async (req, res) => {
  if (!req.user.employeeRef) {
    throw new AppError('No employee profile linked to your account.', 404);
  }
  const employee = await Employee.findById(req.user.employeeRef._id || req.user.employeeRef)
    .populate('onboardingApprovedBy', 'name');
  if (!employee) throw new AppError('Employee profile not found.', 404);

  res.json({ success: true, data: employee });
});

export const createEmployeeManual = asyncHandler(async (req, res) => {
  const {
    fullName,
    email,
    mobile,
    designation,
    department,
    reportingManager = '',
    dateOfJoining,
    employmentType = 'Permanent',
    workLocation = 'Chennai',
    annualCtc = 0,
    password,
  } = req.body;

  if (!fullName || !email || !mobile || !designation || !department) {
    throw new AppError('Full name, email, mobile, designation, and department are required.', 400);
  }

  const normEmail = normalizeEmail(email);
  const existingUser = await User.findOne({ email: normEmail });
  if (existingUser) {
    throw new AppError('A user account with this email address already exists.', 409);
  }

  const employeeId = await generateEmployeeId(new Date().getFullYear());
  const grossMonthly = Math.round(Number(annualCtc || 0) / 12);

  const employee = await Employee.create({
    employeeId,
    fullName: fullName.trim(),
    email: normEmail,
    mobile: mobile.trim(),
    designation: designation.trim(),
    department: department.trim(),
    reportingManager,
    dateOfJoining: dateOfJoining ? new Date(dateOfJoining) : new Date(),
    employmentType,
    workLocation,
    salaryDetails: {
      basic: Math.round(grossMonthly * 0.45),
      hra: Math.round(grossMonthly * 0.2),
      specialAllowance: Math.round(grossMonthly * 0.35),
      grossMonthly,
      annualCtc: Number(annualCtc || 0),
    },
    status: 'Active',
    onboardingApprovedBy: req.user._id,
    onboardingApprovedAt: new Date(),
  });

  const rawActivationToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawActivationToken).digest('hex');

  const user = await User.create({
    name: fullName.trim(),
    email: normEmail,
    passwordHash: await User.hashPassword(password || crypto.randomBytes(12).toString('hex')),
    role: ROLES.EMPLOYEE,
    phone: mobile.trim(),
    designation: designation.trim(),
    department: department.trim(),
    isActive: true,
    isActivated: Boolean(password),
    ...(password
      ? {}
      : {
          activationToken: hashedToken,
          activationExpires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        }),
    employeeRef: employee._id,
  });

  employee.userRef = user._id;
  await employee.save();

  const activationUrl = `${env.CLIENT_URL}/activate-account/${rawActivationToken}`;
  if (!password) {
    try {
      await sendTemplatedEmail({
        to: normEmail,
        templateKey: 'employee_activation',
        variables: {
          employeeName: fullName.trim(),
          employeeId,
          candidateId: 'Direct Entry',
          designation: designation.trim(),
          department: department.trim(),
          email: normEmail,
          activationUrl,
        },
        triggeredBy: req.user._id,
      });
    } catch (err) {
      console.error('[Employee] Activation email error:', err.message);
    }
  }

  await logAudit({
    req,
    action: 'CREATE_EMPLOYEE',
    resourceType: 'Employee',
    resourceId: employee._id,
    details: { employeeId, fullName, department },
  });

  res.status(201).json({
    success: true,
    message: `Employee ${employeeId} created successfully.`,
    activationUrl: password ? null : activationUrl,
    data: employee,
  });
});

export const updateEmployee = asyncHandler(async (req, res) => {
  const employee = await Employee.findById(req.params.id);
  if (!employee) throw new AppError('Employee not found.', 404);

  const fields = [
    'fullName',
    'mobile',
    'designation',
    'department',
    'reportingManager',
    'employmentType',
    'workLocation',
    'status',
    'salaryDetails',
    'bankDetails',
    'permanentAddress',
    'currentAddress',
    'notes',
  ];

  for (const f of fields) {
    if (req.body[f] !== undefined) employee[f] = req.body[f];
  }
  await employee.save();

  if (employee.userRef) {
    await User.findByIdAndUpdate(employee.userRef, {
      name: employee.fullName,
      designation: employee.designation,
      department: employee.department,
      isActive: employee.status === 'Active' || employee.status === 'On Notice',
    });
  }

  await logAudit({
    req,
    action: 'UPDATE_EMPLOYEE',
    resourceType: 'Employee',
    resourceId: employee._id,
    details: { employeeId: employee.employeeId, status: employee.status },
  });

  res.json({ success: true, message: 'Employee record updated.', data: employee });
});
