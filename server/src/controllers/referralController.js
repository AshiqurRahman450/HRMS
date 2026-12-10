import Referral from '../models/Referral.js';
import { ROLES } from '../config/constants.js';
import { AppError, asyncHandler } from '../utils/helpers.js';
import { getCompanySettings } from '../services/settingsService.js';
import { notifyUser } from '../services/notificationService.js';
import { logAudit } from '../services/auditService.js';

export const listReferrals = asyncHandler(async (req, res) => {
  const { rewardStatus, stage } = req.query;
  const filter = {};

  if (req.user.role === ROLES.EMPLOYEE) {
    filter.referredByUserRef = req.user._id;
  }
  if (rewardStatus && rewardStatus !== 'all') filter.rewardStatus = rewardStatus;
  if (stage && stage !== 'all') filter.currentStage = stage;

  const referrals = await Referral.find(filter)
    .sort({ createdAt: -1 })
    .populate('candidateRef', 'candidateId name email mobile applyingPosition department currentStage joiningDate joiningStatus convertedEmployeeId')
    .populate('employeeRef', 'employeeId fullName designation department');

  const settings = await getCompanySettings();

  res.json({
    success: true,
    data: referrals,
    referralPolicy: settings.referralPolicy,
  });
});

export const updateReferralReward = asyncHandler(async (req, res) => {
  const { rewardStatus, rewardAmount, rewardNotes = '' } = req.body;
  if (!['Not Eligible', 'Pending', 'Approved', 'Paid'].includes(rewardStatus)) {
    throw new AppError('Invalid reward status.', 400);
  }

  const referral = await Referral.findById(req.params.id);
  if (!referral) throw new AppError('Referral record not found.', 404);

  referral.rewardStatus = rewardStatus;
  if (rewardAmount !== undefined) referral.rewardAmount = Number(rewardAmount);
  referral.rewardEligible = ['Approved', 'Paid'].includes(rewardStatus);
  referral.rewardNotes = rewardNotes;
  referral.rewardUpdatedBy = req.user._id;
  referral.rewardUpdatedAt = new Date();
  await referral.save();

  await notifyUser({
    recipientUserRef: referral.referredByUserRef,
    recipientRole: ROLES.EMPLOYEE,
    title: `Referral Reward Update: ${rewardStatus}`,
    message: `Your referral reward for ${referral.candidateName} has been updated to "${rewardStatus}" (₹${referral.rewardAmount.toLocaleString('en-IN')}).`,
    type: 'general',
    relatedCandidateRef: referral.candidateRef,
    actionUrl: '/employee/referrals',
  });

  await logAudit({
    req,
    action: 'UPDATE_REFERRAL_REWARD',
    resourceType: 'Referral',
    resourceId: referral._id,
    details: { rewardStatus, rewardAmount: referral.rewardAmount },
  });

  res.json({ success: true, message: 'Referral reward updated.', data: referral });
});
