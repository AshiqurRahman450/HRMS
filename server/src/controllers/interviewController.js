import Interview from '../models/Interview.js';
import Candidate from '../models/Candidate.js';
import CandidateStageHistory from '../models/CandidateStageHistory.js';
import Referral from '../models/Referral.js';
import { ROLES } from '../config/constants.js';
import { AppError, asyncHandler, buildPagination, formatLongDate } from '../utils/helpers.js';
import { getCompanySettings } from '../services/settingsService.js';
import { sendTemplatedEmail } from '../services/emailService.js';
import {
  notifyAgencyForCandidate,
  notifyAllHR,
  notifyReferrerForCandidate,
} from '../services/notificationService.js';
import { logAudit } from '../services/auditService.js';

export const listInterviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = buildPagination(req.query);
  const { candidateId, result, upcomingOnly, search } = req.query;

  const filter = {};
  if (req.user.role === ROLES.AGENCY) {
    const agencyCandidates = await Candidate.find({ agencyRef: req.user.agencyRef?._id }).select('_id');
    filter.candidateRef = { $in: agencyCandidates.map((c) => c._id) };
  } else if (req.user.role === ROLES.EMPLOYEE) {
    const refCandidates = await Candidate.find({ referredByUserRef: req.user._id }).select('_id');
    filter.candidateRef = { $in: refCandidates.map((c) => c._id) };
  }

  if (candidateId) filter.candidateRef = candidateId;
  if (result && result !== 'all') filter.result = result;
  if (upcomingOnly === 'true') {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    filter.interviewDate = { $gte: startOfToday };
    filter.result = 'Pending';
  }
  if (search && search.trim()) {
    const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ candidateName: rx }, { candidateId: rx }, { interviewerName: rx }, { position: rx }];
  }

  const [interviews, total] = await Promise.all([
    Interview.find(filter)
      .sort({ interviewDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('candidateRef', 'candidateId name email mobile source agencyName currentStage'),
    Interview.countDocuments(filter),
  ]);

  const data = interviews.map((iv) => {
    const obj = iv.toObject();
    if (req.user.role === ROLES.AGENCY && !obj.shareFeedbackWithAgency) {
      obj.remarks = 'Detailed feedback not shared by HR';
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
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  });
});

export const scheduleInterview = asyncHandler(async (req, res) => {
  const {
    candidateRef,
    round,
    interviewDate,
    interviewTime,
    mode,
    locationOrLink,
    interviewerName,
    interviewerDesignation,
    remarks = '',
    shareFeedbackWithAgency = true,
    sendNotificationEmail = true,
  } = req.body;

  const candidate = await Candidate.findById(candidateRef);
  if (!candidate) throw new AppError('Candidate not found.', 404);
  if (!candidate.candidateId) {
    throw new AppError(
      'Candidate must be moved to Screening first to generate a Candidate ID before scheduling interviews.',
      400
    );
  }

  const existingCount = await Interview.countDocuments({ candidateRef: candidate._id });

  const interview = await Interview.create({
    candidateRef: candidate._id,
    candidateId: candidate.candidateId,
    candidateName: candidate.name,
    position: candidate.applyingPosition,
    round,
    roundNumber: existingCount + 1,
    interviewDate: new Date(interviewDate),
    interviewTime,
    mode: mode || 'In-Person',
    locationOrLink,
    interviewerName,
    interviewerDesignation,
    remarks,
    shareFeedbackWithAgency,
    result: 'Pending',
    scheduledBy: req.user._id,
  });

  // Auto-advance candidate pipeline stage to matching interview stage
  const prevStage = candidate.currentStage;
  let targetStage = 'Interview Scheduled';
  if (/technical/i.test(round)) targetStage = 'Technical Interview';
  else if (/hr/i.test(round)) targetStage = 'HR Interview';
  else if (/management|final/i.test(round)) targetStage = 'Management Interview';

  if (prevStage !== targetStage) {
    candidate.currentStage = targetStage;
    await candidate.save();

    await CandidateStageHistory.create({
      candidateRef: candidate._id,
      candidateId: candidate.candidateId,
      previousStage: prevStage,
      newStage: targetStage,
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role,
      remarks: `Scheduled ${round} on ${formatLongDate(interviewDate)} at ${interviewTime} with ${interviewerName}.`,
    });

    if (candidate.source === 'Employee Referral') {
      await Referral.findOneAndUpdate({ candidateRef: candidate._id }, { $set: { currentStage: targetStage } });
    }
  }

  // Send interview invitation email if configured
  const settings = await getCompanySettings();
  if (sendNotificationEmail && settings.interviewNotificationsEnabled) {
    try {
      await sendTemplatedEmail({
        to: candidate.email,
        templateKey: 'interview_invitation',
        variables: {
          candidateName: candidate.name,
          candidateId: candidate.candidateId,
          position: candidate.applyingPosition,
          round,
          interviewDate: formatLongDate(interviewDate),
          interviewTime,
          mode: mode || 'In-Person',
          locationOrLink,
          interviewerName,
          interviewerDesignation,
        },
        relatedCandidateRef: candidate._id,
        triggeredBy: req.user._id,
      });
      interview.emailNotificationSent = true;
      await interview.save();
    } catch (err) {
      console.error('[Interview] Failed to send invite email:', err.message);
    }
  }

  // Portal notifications
  await notifyAllHR({
    title: `Interview Scheduled: ${candidate.name}`,
    message: `${round} scheduled for ${candidate.name} (${candidate.candidateId}) on ${formatLongDate(interviewDate)} at ${interviewTime}.`,
    type: 'interview_scheduled',
    relatedCandidateRef: candidate._id,
    actionUrl: '/hr/interviews',
  });

  await notifyAgencyForCandidate({
    candidate,
    title: `Interview Scheduled: ${candidate.name}`,
    message: `${round} scheduled for ${candidate.name} (${candidate.candidateId}) on ${formatLongDate(interviewDate)} at ${interviewTime} (${mode}).`,
    type: 'interview_scheduled',
    actionUrl: '/agency/interviews',
  });

  await notifyReferrerForCandidate({
    candidate,
    title: `Interview Scheduled for Referral`,
    message: `Your referred candidate ${candidate.name} (${candidate.candidateId}) has a ${round} scheduled on ${formatLongDate(interviewDate)}.`,
    type: 'interview_scheduled',
  });

  await logAudit({
    req,
    action: 'SCHEDULE_INTERVIEW',
    resourceType: 'Interview',
    resourceId: interview._id,
    details: { candidateId: candidate.candidateId, round, interviewDate, interviewTime },
  });

  res.status(201).json({ success: true, message: 'Interview scheduled successfully.', data: interview });
});

export const updateInterview = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(req.params.id);
  if (!interview) throw new AppError('Interview record not found.', 404);

  const prevDate = interview.interviewDate?.toISOString().slice(0, 10);
  const prevTime = interview.interviewTime;

  const updatable = [
    'round',
    'interviewDate',
    'interviewTime',
    'mode',
    'locationOrLink',
    'interviewerName',
    'interviewerDesignation',
    'remarks',
    'technicalRating',
    'communicationRating',
    'overallRating',
    'result',
    'shareFeedbackWithAgency',
  ];

  for (const field of updatable) {
    if (req.body[field] !== undefined) {
      interview[field] = field === 'interviewDate' ? new Date(req.body[field]) : req.body[field];
    }
  }
  interview.updatedBy = req.user._id;
  await interview.save();

  const candidate = await Candidate.findById(interview.candidateRef);

  // Send rescheduling email if date or time changed
  const newDateStr = interview.interviewDate?.toISOString().slice(0, 10);
  const rescheduled = (prevDate !== newDateStr || prevTime !== interview.interviewTime) && interview.result === 'Pending';
  if (rescheduled && candidate) {
    const settings = await getCompanySettings();
    if (settings.interviewNotificationsEnabled) {
      try {
        await sendTemplatedEmail({
          to: candidate.email,
          templateKey: 'interview_rescheduling',
          variables: {
            candidateName: candidate.name,
            candidateId: candidate.candidateId || '',
            position: candidate.applyingPosition,
            round: interview.round,
            interviewDate: formatLongDate(interview.interviewDate),
            interviewTime: interview.interviewTime,
            mode: interview.mode,
            locationOrLink: interview.locationOrLink,
          },
          relatedCandidateRef: candidate._id,
          triggeredBy: req.user._id,
        });
      } catch (err) {
        console.error('[Interview] Failed to send reschedule email:', err.message);
      }
    }
  }

  // Optionally sync candidate stage if HR marks interview Selected or Rejected
  if (candidate && req.body.syncCandidateStage && ['Selected', 'Rejected'].includes(interview.result)) {
    const prevStage = candidate.currentStage;
    if (prevStage !== interview.result) {
      candidate.currentStage = interview.result;
      await candidate.save();

      await CandidateStageHistory.create({
        candidateRef: candidate._id,
        candidateId: candidate.candidateId,
        previousStage: prevStage,
        newStage: interview.result,
        updatedBy: req.user._id,
        updatedByName: req.user.name,
        updatedByRole: req.user.role,
        remarks: `Interview (${interview.round}) evaluation result: ${interview.result}. ${interview.remarks || ''}`.trim(),
      });

      if (candidate.source === 'Employee Referral') {
        await Referral.findOneAndUpdate({ candidateRef: candidate._id }, { $set: { currentStage: interview.result } });
      }

      if (interview.result === 'Selected') {
        await notifyAgencyForCandidate({
          candidate,
          title: 'Candidate Selected!',
          message: `Your submitted candidate ${candidate.name} (${candidate.candidateId}) cleared ${interview.round} and has been Selected by Alpha Elevators.`,
          type: 'candidate_selected',
        });
        await notifyReferrerForCandidate({
          candidate,
          title: 'Referred Candidate Selected!',
          message: `Your referred candidate ${candidate.name} (${candidate.candidateId}) has been Selected by Alpha Elevators!`,
          type: 'candidate_selected',
        });
      }
    }
  }

  await logAudit({
    req,
    action: 'UPDATE_INTERVIEW',
    resourceType: 'Interview',
    resourceId: interview._id,
    details: { result: interview.result, overallRating: interview.overallRating, rescheduled },
  });

  res.json({ success: true, message: 'Interview updated successfully.', data: interview });
});
