import Reminder from '../models/Reminder.js';
import Candidate from '../models/Candidate.js';
import { REMINDER_HR_ACTIONS } from '../config/constants.js';
import { AppError, asyncHandler } from '../utils/helpers.js';
import {
  applyHRReminderAction,
  processDueJoiningReminders,
  scheduleTwoDayJoiningReminder,
} from '../services/reminderService.js';
import { logAudit } from '../services/auditService.js';

export const listReminders = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.status = status;

  const reminders = await Reminder.find(filter)
    .sort({ joiningDate: 1, createdAt: -1 })
    .populate('candidateRef', 'candidateId name email mobile applyingPosition department source agencyName currentStage joiningStatus joiningDate joiningRemarks')
    .populate('offerLetterRef', 'offerNumber status dateOfJoining')
    .populate('hrActionBy', 'name email');

  // Also fetch any candidates in Joining Pending with Not Confirmed status as alerts
  const alerts = await Candidate.find({
    currentStage: 'Joining Pending',
    joiningStatus: { $in: ['Pending', 'Not Confirmed', 'Postponed'] },
  })
    .sort({ joiningDate: 1 })
    .select('candidateId name email mobile applyingPosition department joiningDate joiningStatus joiningRemarks source agencyName');

  res.json({ success: true, data: reminders, joiningAlerts: alerts });
});

export const runReminderCheckNow = asyncHandler(async (req, res) => {
  const result = await processDueJoiningReminders();
  await logAudit({
    req,
    action: 'MANUAL_REMINDER_CHECK',
    resourceType: 'Reminder',
    details: result,
  });
  res.json({
    success: true,
    message: `Checked ${result.checked} scheduled reminder(s); triggered ${result.sent} HR joining reminder(s).`,
    data: result,
  });
});

export const createManualReminder = asyncHandler(async (req, res) => {
  const { candidateRef, joiningDate } = req.body;
  const candidate = await Candidate.findById(candidateRef);
  if (!candidate) throw new AppError('Candidate not found.', 404);

  const reminder = await scheduleTwoDayJoiningReminder({
    candidate,
    joiningDate: joiningDate || candidate.joiningDate,
  });
  if (!reminder) throw new AppError('Valid joining date is required to schedule a reminder.', 400);

  res.status(201).json({ success: true, data: reminder });
});

export const takeReminderAction = asyncHandler(async (req, res) => {
  const { action, notes = '', newJoiningDate = null } = req.body;
  if (!REMINDER_HR_ACTIONS.includes(action) || action === 'None') {
    throw new AppError(`Invalid HR joining action: ${action}`, 400);
  }

  const reminder = await Reminder.findById(req.params.id);
  if (!reminder) throw new AppError('Reminder not found.', 404);

  const result = await applyHRReminderAction({
    reminder,
    action,
    notes,
    newJoiningDate,
    hrUser: req.user,
  });

  await logAudit({
    req,
    action: 'JOINING_REMINDER_ACTION',
    resourceType: 'Reminder',
    resourceId: reminder._id,
    details: { candidateId: reminder.candidateId, action, newJoiningDate, notes },
  });

  res.json({
    success: true,
    message: `Joining verification action "${action}" recorded successfully.`,
    data: result,
  });
});
