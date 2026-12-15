import fs from 'fs';
import path from 'path';
import EmployeeIdea from '../models/EmployeeIdea.js';
import Employee from '../models/Employee.js';
import { ROLES } from '../config/constants.js';
import { AppError, asyncHandler, formatLongDate } from '../utils/helpers.js';
import { generateIdeaCode } from '../utils/idGenerator.js';
import { finalizeUploadedFile, UPLOADS_ROOT } from '../services/storageService.js';
import { notifyAllHR, notifyUser } from '../services/notificationService.js';
import { sendEmail } from '../services/emailService.js';
import { getCompanySettings } from '../services/settingsService.js';
import { logAudit } from '../services/auditService.js';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br/>');
}

function cleanupTempFile(file) {
  if (file?.path && fs.existsSync(file.path)) {
    try {
      fs.unlinkSync(file.path);
    } catch {
      // ignore
    }
  }
}

function resolveLocalVoicePath(voiceNote) {
  if (!voiceNote?.url) return null;
  if (voiceNote.filePath && fs.existsSync(voiceNote.filePath)) {
    return voiceNote.filePath;
  }
  const rel = voiceNote.url.replace(/^\/uploads\//, '');
  const candidatePath = path.join(UPLOADS_ROOT, rel);
  return fs.existsSync(candidatePath) ? candidatePath : null;
}

// POST /api/ideas  (Employee submits an Innovative or Crazy Idea via Written Note and/or Voice Note)
export const createIdea = asyncHandler(async (req, res) => {
  const {
    title = '',
    ideaType = 'Innovative Idea',
    category = 'Product & Engineering',
    noteText = '',
    expectedImpact = '',
    durationSeconds = 0,
  } = req.body;

  const cleanTitle = String(title).trim();
  const cleanNote = String(noteText).trim();

  if (!cleanTitle) {
    cleanupTempFile(req.file);
    throw new AppError('Please provide a short title for your idea.', 400);
  }
  if (!cleanNote && !req.file) {
    throw new AppError('Please share either a written note, a voice note, or both.', 400);
  }

  let empRecord = null;
  if (req.user.employeeRef?._id || req.user.employeeRef) {
    empRecord = await Employee.findById(req.user.employeeRef?._id || req.user.employeeRef).select(
      'employeeId fullName email department designation'
    );
  }
  if (!empRecord) {
    empRecord = await Employee.findOne({ $or: [{ userRef: req.user._id }, { email: req.user.email }] }).select(
      'employeeId fullName email department designation'
    );
  }

  let voiceNote = {};
  if (req.file) {
    const uploaded = await finalizeUploadedFile(req.file, 'ideas');
    voiceNote = {
      ...uploaded,
      durationSeconds: Math.max(0, Number(durationSeconds) || 0),
      uploadedAt: new Date(),
    };
  }

  const ideaCode = await generateIdeaCode();

  const idea = await EmployeeIdea.create({
    ideaCode,
    submittedByUserRef: req.user._id,
    employeeRef: empRecord?._id || null,
    employeeId: empRecord?.employeeId || '',
    employeeName: empRecord?.fullName || req.user.name,
    employeeEmail: empRecord?.email || req.user.email,
    department: empRecord?.department || req.user.department || '',
    designation: empRecord?.designation || req.user.designation || '',
    title: cleanTitle,
    ideaType,
    category,
    noteText: cleanNote,
    expectedImpact: String(expectedImpact || '').trim(),
    voiceNote,
    status: 'Submitted',
  });

  const formatLabel = cleanNote && voiceNote.url ? 'Written + Voice Note' : voiceNote.url ? 'Voice Note' : 'Written Note';

  await notifyAllHR({
    title: `New ${ideaType}: ${cleanTitle}`,
    message: `${idea.employeeName}${idea.employeeId ? ` (${idea.employeeId})` : ''} shared an idea (${ideaCode}) via ${formatLabel}. Review and respond or share with Management.`,
    type: 'employee_idea_submitted',
    relatedEntityType: 'EmployeeIdea',
    relatedEntityId: idea._id,
    actionUrl: '/hr/ideas',
  });

  await logAudit({
    req,
    action: 'SUBMIT_EMPLOYEE_IDEA',
    resourceType: 'EmployeeIdea',
    resourceId: idea._id,
    details: { ideaCode, title: cleanTitle, ideaType, category, hasVoiceNote: Boolean(voiceNote.url) },
  });

  res.status(201).json({
    success: true,
    message: `Your idea (${ideaCode}) has been shared with HR! You will be notified as soon as HR responds or shares it with Management.`,
    data: idea,
  });
});

// GET /api/ideas/mine  (Employee views ONLY their own shared ideas)
export const listMyIdeas = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { submittedByUserRef: req.user._id };
  if (status && status !== 'all') filter.status = status;

  const [ideas, allMine] = await Promise.all([
    EmployeeIdea.find(filter).sort({ createdAt: -1 }),
    EmployeeIdea.find({ submittedByUserRef: req.user._id }).select('status sharedWithManagement voiceNote.url'),
  ]);

  const summary = {
    total: allMine.length,
    submitted: allMine.filter((i) => ['Submitted', 'Under HR Review'].includes(i.status)).length,
    responded: allMine.filter((i) => i.status === 'HR Responded').length,
    sharedWithManagement: allMine.filter((i) => i.sharedWithManagement).length,
    approved: allMine.filter((i) => i.status === 'Approved / Implemented').length,
    withVoiceNotes: allMine.filter((i) => Boolean(i.voiceNote?.url)).length,
  };

  res.json({ success: true, data: ideas, summary });
});

// GET /api/ideas  (HR views all employee ideas with filters & KPI stats)
export const listAllIdeas = asyncHandler(async (req, res) => {
  const { status, category, ideaType, hasVoice, sharedWithManagement, search } = req.query;
  const filter = {};

  if (status && status !== 'all') filter.status = status;
  if (category && category !== 'all') filter.category = category;
  if (ideaType && ideaType !== 'all') filter.ideaType = ideaType;
  if (hasVoice === 'true') filter['voiceNote.url'] = { $exists: true, $ne: '' };
  if (hasVoice === 'false') filter.$or = [{ 'voiceNote.url': { $exists: false } }, { 'voiceNote.url': '' }];
  if (sharedWithManagement === 'true') filter.sharedWithManagement = true;
  if (sharedWithManagement === 'false') filter.sharedWithManagement = false;

  if (search && search.trim()) {
    const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const searchOr = [
      { title: rx },
      { ideaCode: rx },
      { noteText: rx },
      { expectedImpact: rx },
      { employeeName: rx },
      { employeeId: rx },
      { department: rx },
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
      delete filter.$or;
    } else {
      filter.$or = searchOr;
    }
  }

  const [ideas, allForKpis, settings] = await Promise.all([
    EmployeeIdea.find(filter).sort({ createdAt: -1 }),
    EmployeeIdea.find({}).select('status sharedWithManagement voiceNote.url'),
    getCompanySettings(),
  ]);

  const summary = {
    total: allForKpis.length,
    newSubmissions: allForKpis.filter((i) => i.status === 'Submitted').length,
    underReview: allForKpis.filter((i) => i.status === 'Under HR Review').length,
    hrResponded: allForKpis.filter((i) => i.status === 'HR Responded').length,
    sharedWithManagement: allForKpis.filter((i) => i.sharedWithManagement).length,
    approved: allForKpis.filter((i) => i.status === 'Approved / Implemented').length,
    withVoiceNotes: allForKpis.filter((i) => Boolean(i.voiceNote?.url)).length,
  };

  res.json({
    success: true,
    data: ideas,
    summary,
    defaultManagementEmail: settings?.email || 'info@alphaelevators.in',
  });
});

// GET /api/ideas/:id/audio  (HR or owning Employee streams the voice note)
export const getIdeaAudio = asyncHandler(async (req, res) => {
  const idea = await EmployeeIdea.findById(req.params.id);
  if (!idea) throw new AppError('Idea record not found.', 404);

  if (req.user.role !== ROLES.HR && String(idea.submittedByUserRef) !== String(req.user._id)) {
    throw new AppError('Forbidden: You can only access voice notes for your own ideas.', 403);
  }

  const vn = idea.voiceNote;
  if (!vn?.url) {
    throw new AppError('No voice note is attached to this idea.', 404);
  }

  if (vn.storageProvider === 'cloudinary' && /^https?:\/\//i.test(vn.url)) {
    return res.redirect(vn.url);
  }

  const absPath = resolveLocalVoicePath(vn);
  if (!absPath) {
    throw new AppError('Voice note file could not be found on server.', 404);
  }

  const stat = fs.statSync(absPath);
  const fileSize = stat.size;
  const contentType = vn.mimeType && vn.mimeType !== 'application/octet-stream' ? vn.mimeType : 'audio/webm';
  const safeName = (vn.originalName || `${idea.ideaCode}_voice_note.webm`).replace(/[^a-zA-Z0-9._-]/g, '_');

  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', contentType);
  res.setHeader(
    'Content-Disposition',
    `${req.query.download === 'true' ? 'attachment' : 'inline'}; filename="${safeName}"`
  );

  const range = req.headers.range;
  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    if (Number.isNaN(start) || start >= fileSize || end >= fileSize || start > end) {
      res.status(416).setHeader('Content-Range', `bytes */${fileSize}`);
      return res.end();
    }
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Content-Length', end - start + 1);
    return fs.createReadStream(absPath, { start, end }).pipe(res);
  }

  res.setHeader('Content-Length', fileSize);
  return fs.createReadStream(absPath).pipe(res);
});

// POST /api/ideas/:id/respond  (HR responds to an employee's idea & updates status)
export const respondToIdea = asyncHandler(async (req, res) => {
  const { message = '', status = 'HR Responded', sendEmailNotification = false } = req.body;
  const cleanMessage = String(message).trim();
  if (!cleanMessage) {
    throw new AppError('Please enter a response message for the employee.', 400);
  }

  const allowedStatuses = [
    'Under HR Review',
    'HR Responded',
    'Shared with Management',
    'Approved / Implemented',
    'Not Selected',
  ];
  const nextStatus = allowedStatuses.includes(status) ? status : 'HR Responded';

  const idea = await EmployeeIdea.findById(req.params.id);
  if (!idea) throw new AppError('Idea not found.', 404);

  idea.status = nextStatus;
  idea.hrResponse = cleanMessage;
  idea.hrRespondedBy = req.user._id;
  idea.hrRespondedByName = req.user.name;
  idea.hrRespondedAt = new Date();
  idea.responses.push({
    message: cleanMessage,
    statusAtResponse: nextStatus,
    respondedBy: req.user._id,
    respondedByName: req.user.name,
    respondedByRole: 'hr',
    isManagementUpdate: false,
  });

  await idea.save();

  await notifyUser({
    recipientUserRef: idea.submittedByUserRef,
    recipientRole: ROLES.EMPLOYEE,
    title: `HR Responded to Your Idea (${idea.ideaCode})`,
    message: `${req.user.name} responded on "${idea.title}" [${nextStatus}]: ${cleanMessage.slice(0, 140)}`,
    type: 'employee_idea_response',
    relatedEntityType: 'EmployeeIdea',
    relatedEntityId: idea._id,
    actionUrl: '/employee/ideas',
  });

  if (sendEmailNotification && idea.employeeEmail) {
    try {
      await sendEmail({
        to: idea.employeeEmail,
        subject: `HR Response to Your Idea (${idea.ideaCode}): ${idea.title}`,
        templateKey: 'idea_hr_response',
        htmlBody: `
          <p>Hi <strong>${escapeHtml(idea.employeeName)}</strong>,</p>
          <p>HR has reviewed and responded to your submitted idea <strong>${escapeHtml(idea.title)}</strong> (<code>${escapeHtml(idea.ideaCode)}</code>).</p>
          <div style="background:#f8fafc; border-left:4px solid #00B4BD; padding:14px 16px; margin:16px 0; border-radius:6px;">
            <p style="margin:0 0 6px; font-size:12px; color:#64748b;"><strong>Status:</strong> ${escapeHtml(nextStatus)} &bull; <strong>Responded By:</strong> ${escapeHtml(req.user.name)}</p>
            <p style="margin:0; color:#0f172a;">${escapeHtml(cleanMessage)}</p>
          </div>
          <p>Log in to your Employee Portal → <strong>COVE – Culling Out Innovative Ideas!</strong> to view the full update or reply.</p>
        `,
        triggeredBy: req.user._id,
      });
    } catch (err) {
      console.error('[Ideas] Failed to email employee HR response:', err.message);
    }
  }

  await logAudit({
    req,
    action: 'HR_RESPOND_IDEA',
    resourceType: 'EmployeeIdea',
    resourceId: idea._id,
    details: { ideaCode: idea.ideaCode, nextStatus },
  });

  res.json({
    success: true,
    message: 'HR response saved and employee has been notified.',
    data: idea,
  });
});

// POST /api/ideas/:id/followup  (Submitting Employee adds a follow-up reply on their own idea)
export const addEmployeeFollowUp = asyncHandler(async (req, res) => {
  const { message = '' } = req.body;
  const cleanMessage = String(message).trim();
  if (!cleanMessage) {
    throw new AppError('Please write a follow-up message.', 400);
  }

  const idea = await EmployeeIdea.findById(req.params.id);
  if (!idea) throw new AppError('Idea not found.', 404);
  if (String(idea.submittedByUserRef) !== String(req.user._id)) {
    throw new AppError('Forbidden: You can only reply on your own submitted ideas.', 403);
  }

  idea.responses.push({
    message: cleanMessage,
    statusAtResponse: idea.status,
    respondedBy: req.user._id,
    respondedByName: req.user.name,
    respondedByRole: 'employee',
    isManagementUpdate: false,
  });
  await idea.save();

  await notifyAllHR({
    title: `Employee Follow-up on Idea ${idea.ideaCode}`,
    message: `${idea.employeeName} replied on "${idea.title}": ${cleanMessage.slice(0, 140)}`,
    type: 'employee_idea_followup',
    relatedEntityType: 'EmployeeIdea',
    relatedEntityId: idea._id,
    actionUrl: '/hr/ideas',
  });

  res.json({
    success: true,
    message: 'Your follow-up note has been sent to HR.',
    data: idea,
  });
});

// POST /api/ideas/:id/share-management  (HR easily escalates & shares an employee idea with Management)
export const shareIdeaWithManagement = asyncHandler(async (req, res) => {
  const {
    managementRecipientNames = 'Senior Management',
    managementRecipientEmails = '',
    managementShareNote = '',
    sendEmailToManagement = true,
  } = req.body;

  const idea = await EmployeeIdea.findById(req.params.id);
  if (!idea) throw new AppError('Idea not found.', 404);

  const cleanNames = String(managementRecipientNames || 'Senior Management').trim();
  const cleanEmails = String(managementRecipientEmails || '').trim();
  const cleanShareNote = String(managementShareNote || '').trim();

  if (sendEmailToManagement && !cleanEmails) {
    throw new AppError('Please enter at least one Management email address to send the brief.', 400);
  }

  idea.sharedWithManagement = true;
  idea.managementSharedAt = new Date();
  idea.managementSharedBy = req.user._id;
  idea.managementSharedByName = req.user.name;
  idea.managementRecipientNames = cleanNames;
  idea.managementRecipientEmails = cleanEmails;
  idea.managementShareNote = cleanShareNote;

  if (idea.status !== 'Approved / Implemented') {
    idea.status = 'Shared with Management';
  }
  if (idea.managementDecision === 'Not Shared') {
    idea.managementDecision = 'Pending Management Review';
  }

  idea.responses.push({
    message:
      cleanShareNote ||
      `HR shared this ${idea.ideaType.toLowerCase()} with ${cleanNames} for leadership review.`,
    statusAtResponse: idea.status,
    respondedBy: req.user._id,
    respondedByName: req.user.name,
    respondedByRole: 'hr',
    isManagementUpdate: true,
  });

  let emailResult = null;
  if (sendEmailToManagement && cleanEmails) {
    const attachments = [];
    const localVoice = resolveLocalVoicePath(idea.voiceNote);
    if (localVoice) {
      attachments.push({
        filename: idea.voiceNote.originalName || `${idea.ideaCode}_voice_note.webm`,
        path: localVoice,
      });
    }

    try {
      emailResult = await sendEmail({
        to: cleanEmails,
        subject: `Employee Innovation Brief (${idea.ideaCode}): ${idea.title}`,
        templateKey: 'idea_shared_management',
        attachments,
        htmlBody: `
          <p>Dear <strong>${escapeHtml(cleanNames)}</strong>,</p>
          <p>HR is pleased to escalate an employee innovation submission for Management review:</p>
          <table style="width:100%; border-collapse:collapse; margin:16px 0; font-size:13px;">
            <tr><td style="padding:8px; border:1px solid #e2e8f0; background:#f8fafc; width:34%;"><strong>Idea Reference</strong></td><td style="padding:8px; border:1px solid #e2e8f0;">${escapeHtml(idea.ideaCode)}</td></tr>
            <tr><td style="padding:8px; border:1px solid #e2e8f0; background:#f8fafc;"><strong>Employee</strong></td><td style="padding:8px; border:1px solid #e2e8f0;">${escapeHtml(idea.employeeName)} ${idea.employeeId ? `(${escapeHtml(idea.employeeId)})` : ''} — ${escapeHtml(idea.designation || 'Team Member')} ${idea.department ? `/ ${escapeHtml(idea.department)}` : ''}</td></tr>
            <tr><td style="padding:8px; border:1px solid #e2e8f0; background:#f8fafc;"><strong>Idea Type &amp; Category</strong></td><td style="padding:8px; border:1px solid #e2e8f0;">${escapeHtml(idea.ideaType)} &bull; ${escapeHtml(idea.category)}</td></tr>
            <tr><td style="padding:8px; border:1px solid #e2e8f0; background:#f8fafc;"><strong>Submitted On</strong></td><td style="padding:8px; border:1px solid #e2e8f0;">${formatLongDate(idea.createdAt)}</td></tr>
            <tr><td style="padding:8px; border:1px solid #e2e8f0; background:#f8fafc;"><strong>Voice Note Attached</strong></td><td style="padding:8px; border:1px solid #e2e8f0;">${idea.voiceNote?.url ? `Yes (${escapeHtml(idea.voiceNote.originalName || 'Audio Recording')})` : 'No'}</td></tr>
          </table>
          <h3 style="margin:18px 0 8px; color:#0F2942;">${escapeHtml(idea.title)}</h3>
          ${idea.noteText ? `<div style="background:#f8fafc; border:1px solid #e2e8f0; padding:14px; border-radius:8px; margin-bottom:12px;"><strong>Employee Note:</strong><br/>${escapeHtml(idea.noteText)}</div>` : ''}
          ${idea.expectedImpact ? `<div style="background:#f0fdfa; border:1px solid #99f6e4; padding:12px; border-radius:8px; margin-bottom:12px;"><strong>Expected Impact:</strong><br/>${escapeHtml(idea.expectedImpact)}</div>` : ''}
          ${cleanShareNote ? `<div style="background:#eff6ff; border-left:4px solid #2563eb; padding:12px 14px; border-radius:6px; margin-bottom:12px;"><strong>HR Recommendation (${escapeHtml(req.user.name)}):</strong><br/>${escapeHtml(cleanShareNote)}</div>` : ''}
          <p style="font-size:12px; color:#64748b;">Shared via Alpha Elevators HRMS — Employee Innovation &amp; Ideas Hub.</p>
        `,
        triggeredBy: req.user._id,
      });
      idea.managementEmailSent = true;
      idea.managementEmailStatus = emailResult?.status || 'Sent';
    } catch (err) {
      idea.managementEmailSent = false;
      idea.managementEmailStatus = `Failed: ${err.message}`;
    }
  }

  await idea.save();

  await notifyUser({
    recipientUserRef: idea.submittedByUserRef,
    recipientRole: ROLES.EMPLOYEE,
    title: `Great News! Idea Shared with Management (${idea.ideaCode})`,
    message: `HR (${req.user.name}) escalated your idea "${idea.title}" to ${cleanNames} for leadership review!`,
    type: 'employee_idea_management',
    relatedEntityType: 'EmployeeIdea',
    relatedEntityId: idea._id,
    actionUrl: '/employee/ideas',
  });

  await logAudit({
    req,
    action: 'SHARE_IDEA_MANAGEMENT',
    resourceType: 'EmployeeIdea',
    resourceId: idea._id,
    details: {
      ideaCode: idea.ideaCode,
      recipients: cleanEmails || cleanNames,
      emailStatus: idea.managementEmailStatus,
    },
  });

  res.json({
    success: true,
    message: sendEmailToManagement
      ? `Idea shared with Management (${cleanNames}) — Email status: ${idea.managementEmailStatus}. Employee notified!`
      : `Idea marked as Shared with Management (${cleanNames}) and employee notified!`,
    data: idea,
  });
});

// PATCH /api/ideas/:id/management-feedback  (HR records Management's decision & feedback)
export const updateManagementDecision = asyncHandler(async (req, res) => {
  const { managementDecision = 'Shortlisted by Management', managementFeedback = '', markApproved = false } = req.body;

  const allowedDecisions = [
    'Pending Management Review',
    'Shortlisted by Management',
    'Approved for Implementation',
    'Deferred',
  ];
  if (!allowedDecisions.includes(managementDecision)) {
    throw new AppError('Invalid management decision.', 400);
  }

  const idea = await EmployeeIdea.findById(req.params.id);
  if (!idea) throw new AppError('Idea not found.', 404);

  idea.sharedWithManagement = true;
  idea.managementDecision = managementDecision;
  idea.managementFeedback = String(managementFeedback || '').trim();
  idea.managementUpdatedAt = new Date();

  if (markApproved || managementDecision === 'Approved for Implementation') {
    idea.status = 'Approved / Implemented';
  } else if (idea.status === 'Submitted' || idea.status === 'Under HR Review') {
    idea.status = 'Shared with Management';
  }

  idea.responses.push({
    message: `Management Update [${managementDecision}]${idea.managementFeedback ? `: ${idea.managementFeedback}` : ''}`,
    statusAtResponse: idea.status,
    respondedBy: req.user._id,
    respondedByName: req.user.name,
    respondedByRole: 'hr',
    isManagementUpdate: true,
  });

  await idea.save();

  await notifyUser({
    recipientUserRef: idea.submittedByUserRef,
    recipientRole: ROLES.EMPLOYEE,
    title: `Management Update on Your Idea (${idea.ideaCode})`,
    message: `Decision: ${managementDecision}${idea.managementFeedback ? ` — ${idea.managementFeedback.slice(0, 140)}` : ''}`,
    type: 'employee_idea_management',
    relatedEntityType: 'EmployeeIdea',
    relatedEntityId: idea._id,
    actionUrl: '/employee/ideas',
  });

  await logAudit({
    req,
    action: 'UPDATE_IDEA_MANAGEMENT_DECISION',
    resourceType: 'EmployeeIdea',
    resourceId: idea._id,
    details: { ideaCode: idea.ideaCode, managementDecision },
  });

  res.json({
    success: true,
    message: `Management decision updated to "${managementDecision}" and employee notified.`,
    data: idea,
  });
});
