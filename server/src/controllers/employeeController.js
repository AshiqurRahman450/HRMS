import crypto from 'crypto';
import ExcelJS from 'exceljs';
import Employee from '../models/Employee.js';
import User from '../models/User.js';
import { ROLES } from '../config/constants.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler, buildPagination, normalizeEmail } from '../utils/helpers.js';
import { generateEmployeeId } from '../utils/idGenerator.js';
import { sendTemplatedEmail } from '../services/emailService.js';
import { logAudit } from '../services/auditService.js';

function parseOptionalDate(val) {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDotDate(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

function computeAeExperience(doj) {
  if (!doj) return '';
  const start = new Date(doj);
  if (Number.isNaN(start.getTime())) return '';
  const now = new Date();
  if (start > now) return '0.0 yrs';
  const diffMonths = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  const yrs = Math.floor(diffMonths / 12);
  const mos = Math.max(0, diffMonths % 12);
  if (yrs === 0) return `${mos} mo`;
  return mos > 0 ? `${yrs} yr ${mos} mo` : `${yrs} yr`;
}

function composeAddressString(details = {}, fallback = '') {
  const parts = [details.address1, details.address2, details.city, details.state, details.pinCode]
    .map((p) => (p ? String(p).trim() : ''))
    .filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : fallback || '';
}

function buildEmployeeFilter(query) {
  const { search, department, status } = query;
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
      { officeEmail: rx },
      { designation: rx },
      { panNumber: rx },
      { costCode: rx },
    ];
  }
  return filter;
}

export const listEmployees = asyncHandler(async (req, res) => {
  const { page, limit, skip } = buildPagination(req.query);
  const filter = buildEmployeeFilter(req.query);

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
  const b = req.body;

  if (!b.fullName || !b.email || !b.mobile || !b.designation || !b.department) {
    throw new AppError('Full name, email, mobile, designation, and department are required.', 400);
  }

  const normEmail = normalizeEmail(b.email);
  const existingUser = await User.findOne({ email: normEmail });
  if (existingUser) {
    throw new AppError('A user account with this email address already exists.', 409);
  }

  const customEmpId = b.employeeId && String(b.employeeId).trim() ? String(b.employeeId).trim() : '';
  const employeeId = customEmpId || (await generateEmployeeId(new Date().getFullYear()));
  const annualCtc = Number(b.annualCtc ?? b.salaryDetails?.annualCtc ?? 0);
  const grossMonthly = Math.round(annualCtc / 12);

  const presentAddr = b.presentAddressDetails || {};
  const permAddr = b.permanentAddressDetails || {};
  const currentAddressStr = composeAddressString(presentAddr, b.currentAddress);
  const permanentAddressStr = composeAddressString(permAddr, b.permanentAddress);

  const employee = await Employee.create({
    employeeId,
    fullName: String(b.fullName).trim(),
    email: normEmail,
    officeEmail: b.officeEmail ? normalizeEmail(b.officeEmail) : '',
    mobile: String(b.mobile).trim(),
    mobile2: (b.mobile2 || '').trim(),
    dob: parseOptionalDate(b.dob),
    gender: b.gender || '',
    bloodGroup: (b.bloodGroup || '').trim(),
    maritalStatus: b.maritalStatus || '',
    panNumber: (b.panNumber || '').trim().toUpperCase(),
    aadharNumber: (b.aadharNumber || '').trim(),
    uanNumber: (b.uanNumber || '').trim(),
    pfNumber: (b.pfNumber || '').trim(),
    esiNumber: (b.esiNumber || '').trim(),
    insuranceNumber: (b.insuranceNumber || '').trim(),
    currentAddress: currentAddressStr,
    permanentAddress: permanentAddressStr,
    presentAddressDetails: {
      address1: presentAddr.address1 || b.currentAddress || '',
      address2: presentAddr.address2 || '',
      city: presentAddr.city || '',
      state: presentAddr.state || '',
      pinCode: presentAddr.pinCode || '',
    },
    permanentAddressDetails: {
      address1: permAddr.address1 || b.permanentAddress || '',
      address2: permAddr.address2 || '',
      city: permAddr.city || '',
      state: permAddr.state || '',
      pinCode: permAddr.pinCode || '',
    },
    education1: (b.education1 || '').trim(),
    education2: (b.education2 || '').trim(),
    lastWorkingCompany: (b.lastWorkingCompany || '').trim(),
    prevTotalExp: (b.prevTotalExp || '').trim(),
    aeExp: (b.aeExp || '').trim(),
    emergencyContactName: (b.emergencyContactName || '').trim(),
    emergencyContactPhone: (b.emergencyContactPhone || '').trim(),
    emergencyContactRelationship: (b.emergencyContactRelationship || '').trim(),
    spouseName: (b.spouseName || '').trim(),
    spouseDob: parseOptionalDate(b.spouseDob),
    dateOfAnniversary: parseOptionalDate(b.dateOfAnniversary),
    kid1Name: (b.kid1Name || '').trim(),
    kid1Dob: parseOptionalDate(b.kid1Dob),
    kid2Name: (b.kid2Name || '').trim(),
    kid2Dob: parseOptionalDate(b.kid2Dob),
    designation: String(b.designation).trim(),
    department: String(b.department).trim(),
    costCode: (b.costCode || '').trim(),
    reportingManager: (b.reportingManager || '').trim(),
    approvedByName: (b.approvedByName || req.user.name || '').trim(),
    dateOfJoining: parseOptionalDate(b.dateOfJoining) || new Date(),
    employmentType: b.employmentType || 'Permanent',
    workLocation: (b.workLocation || 'Chennai').trim(),
    aeDoa: parseOptionalDate(b.aeDoa),
    saDate: parseOptionalDate(b.saDate),
    referralSource: (b.referralSource || '').trim(),
    catLevel: (b.catLevel || '').trim(),
    jdId: (b.jdId || '').trim(),
    positionId: (b.positionId || '').trim(),
    appraiser1: (b.appraiser1 || '').trim(),
    appraiser2: (b.appraiser2 || '').trim(),
    salaryDetails: {
      basic: Math.round(grossMonthly * 0.45),
      hra: Math.round(grossMonthly * 0.2),
      specialAllowance: Math.round(grossMonthly * 0.35),
      grossMonthly,
      annualCtc,
    },
    bankDetails: b.bankDetails || {},
    status: b.status || 'Active',
    onboardingApprovedBy: req.user._id,
    onboardingApprovedAt: new Date(),
    notes: (b.notes || '').trim(),
  });

  const rawActivationToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawActivationToken).digest('hex');

  const user = await User.create({
    name: employee.fullName,
    email: normEmail,
    passwordHash: await User.hashPassword(b.password || crypto.randomBytes(12).toString('hex')),
    role: ROLES.EMPLOYEE,
    phone: employee.mobile,
    designation: employee.designation,
    department: employee.department,
    isActive: true,
    isActivated: Boolean(b.password),
    ...(b.password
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
  if (!b.password) {
    try {
      await sendTemplatedEmail({
        to: normEmail,
        templateKey: 'employee_activation',
        variables: {
          employeeName: employee.fullName,
          employeeId,
          candidateId: 'Direct Entry',
          designation: employee.designation,
          department: employee.department,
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
    details: { employeeId, fullName: employee.fullName, department: employee.department },
  });

  res.status(201).json({
    success: true,
    message: `Employee ${employeeId} created successfully.`,
    activationUrl: b.password ? null : activationUrl,
    data: employee,
  });
});

export const updateEmployee = asyncHandler(async (req, res) => {
  const employee = await Employee.findById(req.params.id);
  if (!employee) throw new AppError('Employee not found.', 404);

  const b = req.body;
  const directFields = [
    'fullName',
    'officeEmail',
    'mobile',
    'mobile2',
    'gender',
    'bloodGroup',
    'maritalStatus',
    'panNumber',
    'aadharNumber',
    'uanNumber',
    'pfNumber',
    'esiNumber',
    'insuranceNumber',
    'education1',
    'education2',
    'lastWorkingCompany',
    'prevTotalExp',
    'aeExp',
    'emergencyContactName',
    'emergencyContactPhone',
    'emergencyContactRelationship',
    'spouseName',
    'kid1Name',
    'kid2Name',
    'designation',
    'department',
    'costCode',
    'reportingManager',
    'approvedByName',
    'employmentType',
    'workLocation',
    'referralSource',
    'catLevel',
    'jdId',
    'positionId',
    'appraiser1',
    'appraiser2',
    'status',
    'bankDetails',
    'notes',
  ];

  for (const f of directFields) {
    if (b[f] !== undefined) employee[f] = b[f];
  }

  const dateFields = ['dob', 'dateOfJoining', 'spouseDob', 'dateOfAnniversary', 'kid1Dob', 'kid2Dob', 'aeDoa', 'saDate'];
  for (const df of dateFields) {
    if (b[df] !== undefined) employee[df] = parseOptionalDate(b[df]);
  }

  if (b.presentAddressDetails !== undefined) {
    employee.presentAddressDetails = b.presentAddressDetails;
    employee.currentAddress = composeAddressString(b.presentAddressDetails, b.currentAddress ?? employee.currentAddress);
  } else if (b.currentAddress !== undefined) {
    employee.currentAddress = b.currentAddress;
  }

  if (b.permanentAddressDetails !== undefined) {
    employee.permanentAddressDetails = b.permanentAddressDetails;
    employee.permanentAddress = composeAddressString(b.permanentAddressDetails, b.permanentAddress ?? employee.permanentAddress);
  } else if (b.permanentAddress !== undefined) {
    employee.permanentAddress = b.permanentAddress;
  }

  if (b.salaryDetails !== undefined) {
    employee.salaryDetails = b.salaryDetails;
  } else if (b.annualCtc !== undefined) {
    const annualCtc = Number(b.annualCtc || 0);
    const grossMonthly = Math.round(annualCtc / 12);
    employee.salaryDetails = {
      ...employee.salaryDetails.toObject(),
      basic: Math.round(grossMonthly * 0.45),
      hra: Math.round(grossMonthly * 0.2),
      specialAllowance: Math.round(grossMonthly * 0.35),
      grossMonthly,
      annualCtc,
    };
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

export const exportEmployeesMaster = asyncHandler(async (req, res) => {
  const filter = buildEmployeeFilter(req.query);
  const employees = await Employee.find(filter)
    .sort({ dateOfJoining: 1, createdAt: 1 })
    .populate('onboardingApprovedBy', 'name')
    .populate('candidateRef', 'source agencyName referredByName');

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Alpha Elevators HRMS';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('EMP Master', {
    views: [{ state: 'frozen', ySplit: 2, xSplit: 3 }],
  });

  // Exact 53 EMP Master Columns (A..BA) + Personal Form Fields (BB..BH)
  const columns = [
    { key: 'slNo', header: 'Sl No', width: 8, color: 'yellow' },
    { key: 'empId', header: 'Emp ID', width: 16, color: 'yellow' },
    { key: 'fullName', header: 'Employee Name', width: 24, color: 'yellow' },
    { key: 'designation', header: 'Designation', width: 24, color: 'red' },
    { key: 'doj', header: 'DOJ', width: 13, color: 'yellow' },
    { key: 'department', header: 'Department', width: 22, color: 'red' },
    { key: 'empType', header: 'Emp Type', width: 14, color: 'red' },
    { key: 'costCode', header: 'Cost Code', width: 14, color: 'red' },
    { key: 'mobile', header: 'Mobile Number', width: 16, color: 'yellow' },
    { key: 'officialNumber', header: 'Official Number', width: 16, color: 'yellow' },
    { key: 'email', header: 'Email ID', width: 28, color: 'yellow' },
    // Present Address (L..P -> cols 12..16)
    { key: 'presAddr1', header: 'Address 1', width: 24, color: 'yellow' },
    { key: 'presAddr2', header: 'Address 2', width: 20, color: 'yellow' },
    { key: 'presCity', header: 'City', width: 15, color: 'yellow' },
    { key: 'presState', header: 'State', width: 15, color: 'yellow' },
    { key: 'presPin', header: 'Pin Code', width: 12, color: 'yellow' },
    // Permanent Address (Q..U -> cols 17..21)
    { key: 'permAddr1', header: 'Address 1', width: 24, color: 'yellow' },
    { key: 'permAddr2', header: 'Address 2', width: 20, color: 'yellow' },
    { key: 'permCity', header: 'City', width: 15, color: 'yellow' },
    { key: 'permState', header: 'State', width: 15, color: 'yellow' },
    { key: 'permPin', header: 'Pin Code', width: 12, color: 'yellow' },
    // Education, Experience & Statutory (V..AG -> cols 22..33)
    { key: 'edu1', header: 'Edu 1', width: 20, color: 'yellow' },
    { key: 'edu2', header: 'Edu 2', width: 18, color: 'yellow' },
    { key: 'prevExp', header: 'Prv Total Exp', width: 14, color: 'yellow' },
    { key: 'aeExp', header: 'AE Exp', width: 12, color: 'yellow' },
    { key: 'aeDoa', header: 'AE DOA', width: 13, color: 'red' },
    { key: 'saDate', header: 'SA Date', width: 13, color: 'red' },
    { key: 'uan', header: 'UAN', width: 16, color: 'red' },
    { key: 'pfNumber', header: 'PF Number', width: 18, color: 'red' },
    { key: 'esiNumber', header: 'ESI Number', width: 16, color: 'red' },
    { key: 'insuranceNumber', header: 'Insurance Number', width: 18, color: 'red' },
    { key: 'dob', header: 'DOB', width: 13, color: 'yellow' },
    { key: 'doa', header: 'DOA', width: 13, color: 'yellow' },
    { key: 'bloodGroup', header: 'Blood Group', width: 13, color: 'yellow' },
    // Emergency Contact Details (AI..AK -> cols 35..37)
    { key: 'emgName', header: 'Name', width: 20, color: 'yellow' },
    { key: 'emgRelation', header: 'Relationship', width: 15, color: 'yellow' },
    { key: 'emgNumber', header: 'Number', width: 16, color: 'yellow' },
    // Family Details (AL..AQ -> cols 38..43)
    { key: 'spouseName', header: 'Spouse Name', width: 20, color: 'yellow' },
    { key: 'spouseDob', header: 'Spouse DOB', width: 13, color: 'yellow' },
    { key: 'kid1Name', header: 'Kid Name 1', width: 18, color: 'yellow' },
    { key: 'kid1Dob', header: 'Kid 1 DOB', width: 13, color: 'yellow' },
    { key: 'kid2Name', header: 'Kid Name 2', width: 18, color: 'yellow' },
    { key: 'kid2Dob', header: 'Kid 2 DOB', width: 13, color: 'yellow' },
    // Office & Reporting Details (AR..BA -> cols 44..53)
    { key: 'referral', header: 'Referral', width: 20, color: 'red' },
    { key: 'officeEmail', header: 'Office Email ID', width: 26, color: 'red' },
    { key: 'catLevel', header: 'CAT Level', width: 13, color: 'red' },
    { key: 'jdId', header: 'JD ID', width: 13, color: 'red' },
    { key: 'positionId', header: 'Position ID', width: 14, color: 'red' },
    { key: 'appraiser1', header: 'Appraiser 1', width: 20, color: 'red' },
    { key: 'appraiser2', header: 'Appraiser 2', width: 20, color: 'red' },
    { key: 'reportingManager', header: 'Reporting Manager', width: 22, color: 'red' },
    { key: 'location', header: 'Location', width: 18, color: 'red' },
    { key: 'remarks', header: 'Remarks', width: 28, color: 'white' },
    // Additional Employee Personal Details Form Fields (BB..BH -> cols 54..60)
    { key: 'panNumber', header: 'PAN Number', width: 16, color: 'yellow' },
    { key: 'aadharNumber', header: 'Aadhar Number', width: 18, color: 'yellow' },
    { key: 'gender', header: 'Gender', width: 12, color: 'yellow' },
    { key: 'maritalStatus', header: 'Marital Status', width: 15, color: 'yellow' },
    { key: 'lastWorkingCompany', header: 'Last Working Company', width: 24, color: 'yellow' },
    { key: 'ctc', header: 'CTC', width: 15, color: 'red' },
    { key: 'approvedBy', header: 'Approved By', width: 20, color: 'red' },
  ];

  // Configure column widths
  sheet.columns = columns.map((c) => ({ key: c.key, width: c.width }));

  // Row 1: Group Super Headers matching attached EMP Master sheet
  const row1 = sheet.getRow(1);
  row1.height = 24;
  sheet.mergeCells('B1:K1');
  sheet.getCell('B1').value = 'ALPHA ELEVATORS — EMPLOYEE MASTER';
  sheet.mergeCells('L1:P1');
  sheet.getCell('L1').value = 'Present Address';
  sheet.mergeCells('Q1:U1');
  sheet.getCell('Q1').value = 'Permanent Address';
  sheet.mergeCells('AI1:AK1');
  sheet.getCell('AI1').value = 'Emergency Contact Details';
  sheet.mergeCells('AL1:AQ1');
  sheet.getCell('AL1').value = 'Family Details';
  sheet.mergeCells('BB1:BH1');
  sheet.getCell('BB1').value = 'Personal Form & Compensation Details';

  ['B1', 'L1', 'Q1', 'AI1', 'AL1', 'BB1'].forEach((addr) => {
    const cell = sheet.getCell(addr);
    cell.font = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F2942' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });

  // Row 2: Styled Column Headers matching EMP Master highlights
  const row2 = sheet.getRow(2);
  row2.height = 24;
  columns.forEach((col, i) => {
    const cell = row2.getCell(i + 1);
    cell.value = col.header;
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF334155' } },
      bottom: { style: 'thin', color: { argb: 'FF334155' } },
      left: { style: 'thin', color: { argb: 'FF334155' } },
      right: { style: 'thin', color: { argb: 'FF334155' } },
    };
    if (col.color === 'yellow') {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF00' } };
      cell.font = { bold: true, size: 10, color: { argb: 'FF0F172A' } };
    } else if (col.color === 'red') {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC00000' } };
      cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    } else {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      cell.font = { bold: true, size: 10, color: { argb: 'FF0F172A' } };
    }
  });

  // Data Rows (Row 3+)
  employees.forEach((e, idx) => {
    const pres = e.presentAddressDetails || {};
    const perm = e.permanentAddressDetails || {};
    const referralLabel =
      e.referralSource ||
      e.candidateRef?.referredByName ||
      e.candidateRef?.agencyName ||
      e.candidateRef?.source ||
      '';

    const row = sheet.addRow({
      slNo: idx + 1,
      empId: e.employeeId || '',
      fullName: e.fullName || '',
      designation: e.designation || '',
      doj: formatDotDate(e.dateOfJoining),
      department: e.department || '',
      empType: e.employmentType || '',
      costCode: e.costCode || '',
      mobile: e.mobile || '',
      officialNumber: e.mobile2 || '',
      email: e.email || '',
      presAddr1: pres.address1 || e.currentAddress || '',
      presAddr2: pres.address2 || '',
      presCity: pres.city || '',
      presState: pres.state || '',
      presPin: pres.pinCode || '',
      permAddr1: perm.address1 || e.permanentAddress || '',
      permAddr2: perm.address2 || '',
      permCity: perm.city || '',
      permState: perm.state || '',
      permPin: perm.pinCode || '',
      edu1: e.education1 || '',
      edu2: e.education2 || '',
      prevExp: e.prevTotalExp || '',
      aeExp: e.aeExp || computeAeExperience(e.dateOfJoining),
      aeDoa: formatDotDate(e.aeDoa),
      saDate: formatDotDate(e.saDate),
      uan: e.uanNumber || '',
      pfNumber: e.pfNumber || '',
      esiNumber: e.esiNumber || '',
      insuranceNumber: e.insuranceNumber || '',
      dob: formatDotDate(e.dob),
      doa: formatDotDate(e.dateOfAnniversary),
      bloodGroup: e.bloodGroup || '',
      emgName: e.emergencyContactName || '',
      emgRelation: e.emergencyContactRelationship || '',
      emgNumber: e.emergencyContactPhone || '',
      spouseName: e.spouseName || '',
      spouseDob: formatDotDate(e.spouseDob),
      kid1Name: e.kid1Name || '',
      kid1Dob: formatDotDate(e.kid1Dob),
      kid2Name: e.kid2Name || '',
      kid2Dob: formatDotDate(e.kid2Dob),
      referral: referralLabel,
      officeEmail: e.officeEmail || '',
      catLevel: e.catLevel || '',
      jdId: e.jdId || '',
      positionId: e.positionId || '',
      appraiser1: e.appraiser1 || '',
      appraiser2: e.appraiser2 || '',
      reportingManager: e.reportingManager || '',
      location: e.workLocation || '',
      remarks: e.notes || '',
      panNumber: e.panNumber || '',
      aadharNumber: e.aadharNumber || '',
      gender: e.gender || '',
      maritalStatus: e.maritalStatus || '',
      lastWorkingCompany: e.lastWorkingCompany || '',
      ctc: e.salaryDetails?.annualCtc || '',
      approvedBy: e.approvedByName || e.onboardingApprovedBy?.name || '',
    });

    row.eachCell((cell) => {
      cell.font = { size: 10 };
      cell.alignment = { vertical: 'middle' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
    });
  });

  await logAudit({
    req,
    action: 'EXPORT_EMP_MASTER',
    resourceType: 'Employee',
    details: { count: employees.length },
  });

  const dateTag = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="Alpha_Elevators_EMP_Master_${dateTag}.xlsx"`);
  await workbook.xlsx.write(res);
  res.end();
});
