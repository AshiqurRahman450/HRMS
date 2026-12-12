import fs from 'fs';
import MagazineIssue from '../models/MagazineIssue.js';
import { ROLES } from '../config/constants.js';
import { AppError, asyncHandler } from '../utils/helpers.js';
import { generateMagazineIssueNumber } from '../utils/idGenerator.js';
import { generateMagazineFromRawContent } from '../services/magazineGeneratorService.js';
import { finalizeUploadedFile } from '../services/storageService.js';
import { notifyAllEmployees } from '../services/notificationService.js';
import { logAudit } from '../services/auditService.js';

function safeJsonParse(val, fallback) {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

function parseBool(val) {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') return val.toLowerCase() === 'true';
  return Boolean(val);
}

function summarizeReactions(reactions = [], currentUserId = null) {
  const counts = { clap: 0, fire: 0, bulb: 0, heart: 0, total: 0 };
  const myReactions = [];
  for (const r of reactions) {
    if (counts[r.type] !== undefined) {
      counts[r.type] += 1;
      counts.total += 1;
    }
    if (currentUserId && String(r.userRef) === String(currentUserId)) {
      myReactions.push(r.type);
    }
  }
  return { counts, myReactions };
}

function decorateIssue(doc, userId) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const { counts, myReactions } = summarizeReactions(obj.reactions, userId);
  obj.reactionCounts = counts;
  obj.myReactions = myReactions;
  obj.uniqueReads = Array.isArray(obj.viewedByUserIds) ? obj.viewedByUserIds.length : obj.views || 0;
  delete obj.viewedByUserIds;
  return obj;
}

// POST /api/magazines/generate-preview  (HR pastes meeting notes -> instant auto-generated magazine JSON)
export const previewAutoGenerate = asyncHandler(async (req, res) => {
  const { rawContent = '', meetingTitle = '', meetingDate = null, attendees = '', theme = 'navy-executive', coverTag = 'MANAGEMENT DIGEST' } = req.body;

  if (!String(rawContent).trim()) {
    throw new AppError('Please paste the management meeting content first to generate a magazine.', 400);
  }

  const generated = generateMagazineFromRawContent({
    rawContent,
    meetingTitle,
    meetingDate,
    attendees,
    theme,
    coverTag,
  });

  res.json({
    success: true,
    message: 'Magazine layout automatically generated from your management meeting notes.',
    data: generated,
  });
});

// POST /api/magazines  (HR creates Draft or directly Publishes Magazine to All Employees)
export const createMagazine = asyncHandler(async (req, res) => {
  const {
    rawContent = '',
    meetingTitle = '',
    meetingDate = '',
    attendees = '',
    headline = '',
    subheadline = '',
    coverTag = 'MANAGEMENT DIGEST',
    editionLabel = '',
    theme = 'navy-executive',
    executiveSummary = '',
    pullQuote = null,
    highlights = null,
    sections = null,
    keyTakeaways = null,
    shoutouts = null,
    readingTimeMinutes = null,
    publishNow = false,
  } = req.body;

  const cleanRaw = String(rawContent || '').trim();
  if (!cleanRaw) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch {}
    }
    throw new AppError('Please paste the management meeting content before saving or posting.', 400);
  }

  // Run auto-generator as baseline, then overlay any HR editorial tweaks
  const auto = generateMagazineFromRawContent({
    rawContent: cleanRaw,
    meetingTitle,
    meetingDate: meetingDate || new Date(),
    attendees,
    theme,
    coverTag,
  });

  const parsedPullQuote = safeJsonParse(pullQuote, null);
  const parsedHighlights = safeJsonParse(highlights, null);
  const parsedSections = safeJsonParse(sections, null);
  const parsedTakeaways = safeJsonParse(keyTakeaways, null);
  const parsedShoutouts = safeJsonParse(shoutouts, null);

  let coverImageUrl = '';
  let coverImagePath = '';
  if (req.file) {
    const uploaded = await finalizeUploadedFile(req.file, 'magazine');
    coverImageUrl = uploaded.url;
    coverImagePath = uploaded.filePath || '';
  }

  const shouldPublish = parseBool(publishNow);
  const { issueNumber, issueCode } = await generateMagazineIssueNumber();

  const issue = await MagazineIssue.create({
    issueCode,
    issueNumber,
    editionLabel: String(editionLabel || '').trim() || auto.editionLabel,
    meetingTitle: String(meetingTitle || '').trim() || auto.meetingTitle,
    meetingDate: meetingDate ? new Date(meetingDate) : auto.meetingDate,
    attendees: String(attendees || '').trim() || auto.attendees,
    rawContent: cleanRaw,
    headline: String(headline || '').trim() || auto.headline,
    subheadline: String(subheadline || '').trim() || auto.subheadline,
    coverTag: String(coverTag || '').trim().toUpperCase() || auto.coverTag,
    theme: theme || auto.theme,
    coverImageUrl,
    coverImagePath,
    executiveSummary: String(executiveSummary || '').trim() || auto.executiveSummary,
    pullQuote: parsedPullQuote?.text ? parsedPullQuote : auto.pullQuote,
    highlights: Array.isArray(parsedHighlights) && parsedHighlights.length > 0 ? parsedHighlights : auto.highlights,
    sections: Array.isArray(parsedSections) && parsedSections.length > 0 ? parsedSections : auto.sections,
    keyTakeaways: Array.isArray(parsedTakeaways) ? parsedTakeaways : auto.keyTakeaways,
    shoutouts: Array.isArray(parsedShoutouts) ? parsedShoutouts : auto.shoutouts,
    readingTimeMinutes: Number(readingTimeMinutes) || auto.readingTimeMinutes,
    status: shouldPublish ? 'Published' : 'Draft',
    publishedAt: shouldPublish ? new Date() : null,
    createdBy: req.user._id,
    createdByName: req.user.name,
    publishedBy: shouldPublish ? req.user._id : null,
    publishedByName: shouldPublish ? req.user.name : '',
  });

  if (shouldPublish) {
    const notifs = await notifyAllEmployees({
      title: `New Magazine Issue #${String(issue.issueNumber).padStart(2, '0')}: ${issue.headline}`,
      message: `${issue.subheadline || 'Read the latest highlights from Alpha Elevators Management Meeting.'}`,
      type: 'magazine_published',
      relatedEntityType: 'MagazineIssue',
      relatedEntityId: issue._id,
      actionUrl: '/employee/magazine',
    });
    issue.notifiedEmployeesCount = notifs.length;
    await issue.save();
  }

  await logAudit({
    req,
    action: shouldPublish ? 'PUBLISH_MAGAZINE_ISSUE' : 'CREATE_MAGAZINE_DRAFT',
    resourceType: 'MagazineIssue',
    resourceId: issue._id,
    details: {
      issueCode,
      issueNumber,
      headline: issue.headline,
      status: issue.status,
      notifiedEmployeesCount: issue.notifiedEmployeesCount,
    },
  });

  res.status(201).json({
    success: true,
    message: shouldPublish
      ? `Magazine Issue #${String(issue.issueNumber).padStart(2, '0')} published! All employees can now read it (${issue.notifiedEmployeesCount} notified).`
      : `Magazine Issue #${String(issue.issueNumber).padStart(2, '0')} saved as draft.`,
    data: decorateIssue(issue, req.user._id),
  });
});

// GET /api/magazines  (HR sees all Drafts + Published; Employees ONLY see Published!)
export const listMagazines = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};

  if (req.user.role === ROLES.EMPLOYEE) {
    filter.status = 'Published';
  } else if (status && status !== 'all') {
    filter.status = status;
  }

  if (search && search.trim()) {
    const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { headline: rx },
      { subheadline: rx },
      { issueCode: rx },
      { meetingTitle: rx },
      { editionLabel: rx },
      { executiveSummary: rx },
    ];
  }

  const sortOrder =
    req.user.role === ROLES.EMPLOYEE ? { publishedAt: -1, createdAt: -1 } : { createdAt: -1 };

  const issues = await MagazineIssue.find(filter).sort(sortOrder);
  const decorated = issues.map((i) => decorateIssue(i, req.user._id));

  let summary = null;
  if (req.user.role === ROLES.HR) {
    const all = await MagazineIssue.find({}).select('status views viewedByUserIds reactions');
    summary = {
      totalIssues: all.length,
      publishedCount: all.filter((i) => i.status === 'Published').length,
      draftCount: all.filter((i) => i.status === 'Draft').length,
      totalReads: all.reduce((acc, i) => acc + (i.viewedByUserIds?.length || i.views || 0), 0),
      totalReactions: all.reduce((acc, i) => acc + (i.reactions?.length || 0), 0),
    };
  }

  res.json({ success: true, data: decorated, summary });
});

// GET /api/magazines/:id  (Read single magazine issue + record employee view)
export const getMagazineById = asyncHandler(async (req, res) => {
  const issue = await MagazineIssue.findById(req.params.id);
  if (!issue) throw new AppError('Magazine issue not found.', 404);

  if (req.user.role !== ROLES.HR && issue.status !== 'Published') {
    throw new AppError('Forbidden: This magazine draft is not published yet.', 403);
  }

  // Record unique employee read cleanly
  if (req.user.role === ROLES.EMPLOYEE) {
    const alreadyViewed = issue.viewedByUserIds.some((uid) => String(uid) === String(req.user._id));
    if (!alreadyViewed) {
      issue.viewedByUserIds.push(req.user._id);
    }
    issue.views = (issue.views || 0) + 1;
    await issue.save();
  }

  res.json({ success: true, data: decorateIssue(issue, req.user._id) });
});

// PUT /api/magazines/:id  (HR updates magazine content, theme, or cover image)
export const updateMagazine = asyncHandler(async (req, res) => {
  const issue = await MagazineIssue.findById(req.params.id);
  if (!issue) throw new AppError('Magazine issue not found.', 404);

  const simpleFields = [
    'meetingTitle',
    'attendees',
    'rawContent',
    'headline',
    'subheadline',
    'coverTag',
    'editionLabel',
    'theme',
    'executiveSummary',
  ];
  for (const f of simpleFields) {
    if (req.body[f] !== undefined) issue[f] = req.body[f];
  }
  if (req.body.meetingDate) issue.meetingDate = new Date(req.body.meetingDate);
  if (req.body.readingTimeMinutes) issue.readingTimeMinutes = Number(req.body.readingTimeMinutes) || issue.readingTimeMinutes;

  if (req.body.pullQuote !== undefined) {
    const pq = safeJsonParse(req.body.pullQuote, null);
    if (pq) issue.pullQuote = pq;
  }
  if (req.body.highlights !== undefined) {
    const hl = safeJsonParse(req.body.highlights, null);
    if (Array.isArray(hl)) issue.highlights = hl;
  }
  if (req.body.sections !== undefined) {
    const sec = safeJsonParse(req.body.sections, null);
    if (Array.isArray(sec)) issue.sections = sec;
  }
  if (req.body.keyTakeaways !== undefined) {
    const kt = safeJsonParse(req.body.keyTakeaways, null);
    if (Array.isArray(kt)) issue.keyTakeaways = kt;
  }
  if (req.body.shoutouts !== undefined) {
    const sh = safeJsonParse(req.body.shoutouts, null);
    if (Array.isArray(sh)) issue.shoutouts = sh;
  }

  if (req.file) {
    const uploaded = await finalizeUploadedFile(req.file, 'magazine');
    issue.coverImageUrl = uploaded.url;
    issue.coverImagePath = uploaded.filePath || '';
  }

  await issue.save();

  await logAudit({
    req,
    action: 'UPDATE_MAGAZINE_ISSUE',
    resourceType: 'MagazineIssue',
    resourceId: issue._id,
    details: { issueCode: issue.issueCode, headline: issue.headline },
  });

  res.json({
    success: true,
    message: 'Magazine issue updated successfully.',
    data: decorateIssue(issue, req.user._id),
  });
});

// POST /api/magazines/:id/publish  (HR posts a Draft magazine to All Employees)
export const publishMagazine = asyncHandler(async (req, res) => {
  const issue = await MagazineIssue.findById(req.params.id);
  if (!issue) throw new AppError('Magazine issue not found.', 404);

  const wasAlreadyPublished = issue.status === 'Published';
  issue.status = 'Published';
  issue.publishedAt = issue.publishedAt || new Date();
  issue.publishedBy = req.user._id;
  issue.publishedByName = req.user.name;

  let notifiedCount = issue.notifiedEmployeesCount || 0;
  if (!wasAlreadyPublished) {
    const notifs = await notifyAllEmployees({
      title: `New Magazine Issue #${String(issue.issueNumber).padStart(2, '0')}: ${issue.headline}`,
      message: `${issue.subheadline || 'Read the latest highlights from Alpha Elevators Management Meeting.'}`,
      type: 'magazine_published',
      relatedEntityType: 'MagazineIssue',
      relatedEntityId: issue._id,
      actionUrl: '/employee/magazine',
    });
    notifiedCount = notifs.length;
    issue.notifiedEmployeesCount = notifiedCount;
  }

  await issue.save();

  await logAudit({
    req,
    action: 'PUBLISH_MAGAZINE_ISSUE',
    resourceType: 'MagazineIssue',
    resourceId: issue._id,
    details: { issueCode: issue.issueCode, notifiedEmployeesCount: notifiedCount },
  });

  res.json({
    success: true,
    message: wasAlreadyPublished
      ? 'This magazine issue is already published to all employees.'
      : `Magazine Issue #${String(issue.issueNumber).padStart(2, '0')} is now live for all employees (${notifiedCount} notified)!`,
    data: decorateIssue(issue, req.user._id),
  });
});

// POST /api/magazines/:id/unpublish  (HR moves a Published issue back to Draft)
export const unpublishMagazine = asyncHandler(async (req, res) => {
  const issue = await MagazineIssue.findById(req.params.id);
  if (!issue) throw new AppError('Magazine issue not found.', 404);

  issue.status = 'Draft';
  await issue.save();

  res.json({
    success: true,
    message: 'Magazine issue moved back to Draft (hidden from employees).',
    data: decorateIssue(issue, req.user._id),
  });
});

// DELETE /api/magazines/:id  (HR deletes a magazine issue)
export const deleteMagazine = asyncHandler(async (req, res) => {
  const issue = await MagazineIssue.findById(req.params.id);
  if (!issue) throw new AppError('Magazine issue not found.', 404);

  if (issue.coverImagePath && fs.existsSync(issue.coverImagePath)) {
    try {
      fs.unlinkSync(issue.coverImagePath);
    } catch {}
  }

  await MagazineIssue.deleteOne({ _id: issue._id });

  await logAudit({
    req,
    action: 'DELETE_MAGAZINE_ISSUE',
    resourceType: 'MagazineIssue',
    resourceId: issue._id,
    details: { issueCode: issue.issueCode, headline: issue.headline },
  });

  res.json({ success: true, message: `Magazine issue ${issue.issueCode} deleted.` });
});

// POST /api/magazines/:id/react  (Employee/HR toggles applause/reaction on a published issue)
export const toggleReaction = asyncHandler(async (req, res) => {
  const { type = 'clap' } = req.body;
  if (!['clap', 'fire', 'bulb', 'heart'].includes(type)) {
    throw new AppError('Invalid reaction type.', 400);
  }

  const issue = await MagazineIssue.findById(req.params.id);
  if (!issue) throw new AppError('Magazine issue not found.', 404);
  if (req.user.role !== ROLES.HR && issue.status !== 'Published') {
    throw new AppError('Cannot react to an unpublished draft.', 403);
  }

  const idx = issue.reactions.findIndex(
    (r) => String(r.userRef) === String(req.user._id) && r.type === type
  );
  if (idx >= 0) {
    issue.reactions.splice(idx, 1);
  } else {
    issue.reactions.push({ userRef: req.user._id, type });
  }
  await issue.save();

  res.json({
    success: true,
    data: decorateIssue(issue, req.user._id),
  });
});
