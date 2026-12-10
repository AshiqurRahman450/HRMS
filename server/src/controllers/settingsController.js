import EmailLog from '../models/EmailLog.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler, AppError, buildPagination } from '../utils/helpers.js';
import { getCompanySettings, updateCompanySettings } from '../services/settingsService.js';
import { finalizeUploadedFile } from '../services/storageService.js';
import { attemptEmailDelivery } from '../services/emailService.js';
import { logAudit } from '../services/auditService.js';

export const getPublicBranding = asyncHandler(async (_req, res) => {
  const settings = await getCompanySettings();
  res.json({
    success: true,
    data: {
      companyName: settings.companyName,
      legalName: settings.legalName,
      logoLightUrl: settings.logoLightUrl,
      logoDarkUrl: settings.logoDarkUrl,
      website: settings.website,
      email: settings.email,
      phone: settings.phone,
      departments: settings.departments,
      referralPolicy: settings.referralPolicy,
    },
  });
});

export const getSettings = asyncHandler(async (_req, res) => {
  const settings = await getCompanySettings();
  res.json({ success: true, data: settings });
});

export const saveSettings = asyncHandler(async (req, res) => {
  const updated = await updateCompanySettings(req.body);
  await logAudit({
    req,
    action: 'UPDATE_COMPANY_SETTINGS',
    resourceType: 'CompanySettings',
    resourceId: updated._id,
    details: { updatedKeys: Object.keys(req.body || {}) },
  });
  res.json({ success: true, message: 'System settings saved successfully.', data: updated });
});

export const uploadCompanyLogo = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Please choose a logo image file.', 400);
  const variant = req.body.variant === 'light' ? 'logoLightUrl' : 'logoDarkUrl';
  const uploaded = await finalizeUploadedFile(req.file, 'branding');
  const updated = await updateCompanySettings({ [variant]: uploaded.url });

  await logAudit({
    req,
    action: 'UPLOAD_COMPANY_LOGO',
    resourceType: 'CompanySettings',
    resourceId: updated._id,
    details: { variant, url: uploaded.url },
  });

  res.json({
    success: true,
    message: 'Company logo updated successfully.',
    url: uploaded.url,
    data: updated,
  });
});

export const listEmailLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = buildPagination(req.query);
  const { status, templateKey } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.status = status;
  if (templateKey && templateKey !== 'all') filter.templateKey = templateKey;

  const [logs, total] = await Promise.all([
    EmailLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-htmlBody')
      .populate('relatedCandidateRef', 'candidateId name'),
    EmailLog.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: logs,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  });
});

export const retryEmail = asyncHandler(async (req, res) => {
  const log = await EmailLog.findById(req.params.id);
  if (!log) throw new AppError('Email log not found.', 404);
  const updated = await attemptEmailDelivery(log);
  res.json({ success: true, message: `Email delivery retried (${updated.status}).`, data: updated });
});

export const listAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = buildPagination(req.query);
  const { action, resourceType, role } = req.query;
  const filter = {};
  if (action && action !== 'all') filter.action = action;
  if (resourceType && resourceType !== 'all') filter.resourceType = resourceType;
  if (role && role !== 'all') filter.userRole = role;

  const [logs, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    AuditLog.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: logs,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  });
});
