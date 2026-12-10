import Reminder from '../models/Reminder.js';
import Candidate from '../models/Candidate.js';
import CandidateStageHistory from '../models/CandidateStageHistory.js';
import User from '../models/User.js';
import { ROLES } from '../config/constants.js';
import { getCompanySettings } from './settingsService.js';
import { notifyAllHR, notifyAgencyForCandidate, notifyReferrerForCandidate } from './notificationService.js';
import { sendTemplatedEmail } from './emailService.js';
import { formatLongDate } from '../utils/helpers.js';

export async function scheduleTwoDayJoiningReminder({ candidate, offerLetter = null, joiningDate }) {
  if (!candidate || !joiningDate) return null;
  const settings = await getCompanySettings();
  const daysBefore = settings.joiningReminderDaysBefore || 2;

  const jDate = new Date(joiningDate);
  if (Number.isNaN(jDate.getTime())) return null;

  const scheduledFor = new Date(jDate.getTime() - daysBefore * 24 * 60 * 60 * 1000);
  scheduledFor.setHours(9, 0, 0, 0);

  const dateKey = jDate.toISOString().slice(0, 10);
  const uniqueKey = `JOINING_2_DAY_${candidate._id}_${dateKey}`;

  // Supersede older scheduled reminders for the same candidate if joining date changed
  await Reminder.updateMany(
    {
      candidateRef: candidate._id,
      type: 'JOINING_2_DAY',
      uniqueKey: { $ne: uniqueKey },
      status: { $in: ['Scheduled', 'Sent'] },
    },
    { $set: { status: 'Superseded' } }
  );

  // Prevent duplicates via uniqueKey upsert
  const existing = await Reminder.findOne({ uniqueKey });
  if (existing) {
    return existing;
  }

  const reminder = await Reminder.create({
    uniqueKey,
    type: 'JOINING_2_DAY',
    candidateRef: candidate._id,
    candidateId: candidate.candidateId || '',
    candidateName: candidate.name,
    offerLetterRef: offerLetter?._id || null,
    joiningDate: jDate,
    scheduledFor,
    status: 'Scheduled',
    executionHistory: [
      {
        executedAt: new Date(),
        outcome: 'Scheduled',
        message: `2-day joining reminder scheduled for ${formatLongDate(scheduledFor)} (Joining Date: ${formatLongDate(jDate)}).`,
      },
    ],
  });

  // Immediately check if reminder is already due (e.g. joining date is within 2 days)
  if (scheduledFor <= new Date()) {
    await triggerSingleReminder(reminder);
  }

  return reminder;
}

export async function triggerSingleReminder(reminder) {
  const candidate = await Candidate.findById(reminder.candidateRef);
  if (!candidate) {
    reminder.status = 'Cancelled';
    reminder.executionHistory.push({
      executedAt: new Date(),
      outcome: 'Cancelled',
      message: 'Candidate record no longer exists.',
    });
    await reminder.save();
    return false;
  }

  // Skip if candidate already joined or cancelled
  if (['Joined', 'Onboarding Completed', 'Rejected'].includes(candidate.currentStage)) {
    reminder.status = 'Cancelled';
    reminder.executionHistory.push({
      executedAt: new Date(),
      outcome: 'Cancelled',
      message: `Skipped because candidate is already in stage: ${candidate.currentStage}.`,
    });
    await reminder.save();
    return false;
  }

  const message = `Joining verification required: Candidate ${candidate.name} – ${candidate.candidateId || 'Pending ID'} is scheduled to join in two days. Please contact the candidate and confirm joining.`;

  await notifyAllHR({
    title: 'Joining Verification Required (2-Day Reminder)',
    message,
    type: 'joining_reminder',
    relatedCandidateRef: candidate._id,
    relatedEntityType: 'Reminder',
    relatedEntityId: reminder._id,
    actionUrl: '/hr/joining-reminders',
  });

  // Email all active HR users
  const hrUsers = await User.find({ role: ROLES.HR, isActive: true }).select('email');
  for (const hr of hrUsers) {
    try {
      await sendTemplatedEmail({
        to: hr.email,
        templateKey: 'joining_reminder',
        variables: {
          candidateName: candidate.name,
          candidateId: candidate.candidateId || 'Pending ID',
          designation: candidate.applyingPosition,
          joiningDate: formatLongDate(reminder.joiningDate),
          mobile: candidate.mobile,
          email: candidate.email,
        },
        relatedCandidateRef: candidate._id,
      });
    } catch (err) {
      console.error('[ReminderService] Failed to send HR reminder email:', err.message);
    }
  }

  reminder.status = 'Sent';
  reminder.sentAt = new Date();
  reminder.executionHistory.push({
    executedAt: new Date(),
    outcome: 'Sent',
    message,
  });
  await reminder.save();
  return true;
}

export async function processDueJoiningReminders() {
  const now = new Date();
  const dueReminders = await Reminder.find({
    type: 'JOINING_2_DAY',
    status: 'Scheduled',
    scheduledFor: { $lte: now },
  });

  let sentCount = 0;
  for (const rem of dueReminders) {
    const sent = await triggerSingleReminder(rem);
    if (sent) sentCount += 1;
  }
  return { checked: dueReminders.length, sent: sentCount };
}

export async function applyHRReminderAction({ reminder, action, notes = '', newJoiningDate = null, hrUser }) {
  const candidate = await Candidate.findById(reminder.candidateRef);
  if (!candidate) {
    throw new Error('Candidate not found for this reminder');
  }

  const prevStage = candidate.currentStage;
  reminder.hrAction = action;
  reminder.hrActionBy = hrUser._id;
  reminder.hrActionAt = new Date();
  reminder.hrActionNotes = notes;
  reminder.status = 'Actioned';

  if (action === 'Confirm Joining') {
    candidate.joiningStatus = 'Confirmed';
    candidate.joiningRemarks = notes || 'Joining confirmed by candidate during 2-day verification call.';
    if (candidate.currentStage === 'Offer Accepted' || candidate.currentStage === 'Offer Letter Generated') {
      candidate.currentStage = 'Joining Pending';
    }
  } else if (action === 'Joining Not Confirmed') {
    candidate.joiningStatus = 'Not Confirmed';
    candidate.currentStage = 'Joining Pending';
    candidate.joiningRemarks = notes || 'Candidate did not confirm joining; kept in Joining Pending with HR alert.';
  } else if (action === 'Candidate Requested Postponement' || action === 'Reschedule Joining Date') {
    if (!newJoiningDate) {
      throw new Error('New joining date is required when postponing or rescheduling joining.');
    }
    const parsedDate = new Date(newJoiningDate);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new Error('Invalid rescheduled joining date provided.');
    }
    candidate.joiningStatus = 'Postponed';
    candidate.joiningDate = parsedDate;
    candidate.currentStage = 'Joining Pending';
    candidate.joiningRemarks = notes || `Joining rescheduled to ${formatLongDate(parsedDate)}.`;
    reminder.rescheduledJoiningDate = parsedDate;
  } else if (action === 'Candidate Not Joining') {
    candidate.joiningStatus = 'Not Joining';
    candidate.joiningRemarks = notes || 'Candidate declined/not joining.';
    candidate.currentStage = 'Rejected';
  }

  await candidate.save();

  reminder.executionHistory.push({
    executedAt: new Date(),
    outcome: `HR Action: ${action}`,
    message: notes || `Actioned by ${hrUser.name}`,
  });
  await reminder.save();

  await CandidateStageHistory.create({
    candidateRef: candidate._id,
    candidateId: candidate.candidateId || null,
    previousStage: prevStage,
    newStage: candidate.currentStage,
    updatedBy: hrUser._id,
    updatedByName: hrUser.name,
    updatedByRole: hrUser.role,
    remarks: `Joining Verification Action: ${action}${notes ? ` — ${notes}` : ''}`,
    metadata: { action, newJoiningDate },
  });

  // Schedule a fresh 2-day reminder if rescheduled/postponed
  let newReminder = null;
  if ((action === 'Candidate Requested Postponement' || action === 'Reschedule Joining Date') && newJoiningDate) {
    newReminder = await scheduleTwoDayJoiningReminder({
      candidate,
      offerLetter: reminder.offerLetterRef ? { _id: reminder.offerLetterRef } : null,
      joiningDate: newJoiningDate,
    });
  }

  // Keep agency / referring employee informed about joining status changes
  if (candidate.source === 'Agency') {
    await notifyAgencyForCandidate({
      candidate,
      title: `Joining Status Update: ${candidate.name}`,
      message: `Joining verification updated to "${candidate.joiningStatus}" for ${candidate.name} (${candidate.candidateId || ''}).`,
      type: 'stage_change',
    });
  } else if (candidate.source === 'Employee Referral') {
    await notifyReferrerForCandidate({
      candidate,
      title: `Referral Joining Update: ${candidate.name}`,
      message: `Joining verification updated to "${candidate.joiningStatus}" for your referred candidate ${candidate.name}.`,
      type: 'stage_change',
    });
  }

  return { reminder, candidate, newReminder };
}
