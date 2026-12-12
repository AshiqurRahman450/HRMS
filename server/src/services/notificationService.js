import Notification from '../models/Notification.js';
import User from '../models/User.js';
import Agency from '../models/Agency.js';
import { ROLES } from '../config/constants.js';

export async function notifyUser({
  recipientUserRef,
  recipientRole,
  title,
  message,
  type = 'general',
  relatedCandidateRef = null,
  relatedEntityType = '',
  relatedEntityId = '',
  actionUrl = '',
}) {
  if (!recipientUserRef) return null;
  return Notification.create({
    recipientUserRef,
    recipientRole,
    title,
    message,
    type,
    relatedCandidateRef,
    relatedEntityType,
    relatedEntityId: String(relatedEntityId || ''),
    actionUrl,
  });
}

export async function notifyAllHR({
  title,
  message,
  type = 'general',
  relatedCandidateRef = null,
  relatedEntityType = '',
  relatedEntityId = '',
  actionUrl = '',
}) {
  const hrUsers = await User.find({ role: ROLES.HR, isActive: true }).select('_id');
  if (!hrUsers.length) return [];
  const docs = hrUsers.map((u) => ({
    recipientUserRef: u._id,
    recipientRole: ROLES.HR,
    title,
    message,
    type,
    relatedCandidateRef,
    relatedEntityType,
    relatedEntityId: String(relatedEntityId || ''),
    actionUrl,
  }));
  return Notification.insertMany(docs);
}

export async function notifyAllEmployees({
  title,
  message,
  type = 'general',
  relatedEntityType = '',
  relatedEntityId = '',
  actionUrl = '/employee/dashboard',
}) {
  const empUsers = await User.find({ role: ROLES.EMPLOYEE, isActive: true }).select('_id');
  if (!empUsers.length) return [];
  const docs = empUsers.map((u) => ({
    recipientUserRef: u._id,
    recipientRole: ROLES.EMPLOYEE,
    title,
    message,
    type,
    relatedEntityType,
    relatedEntityId: String(relatedEntityId || ''),
    actionUrl,
  }));
  return Notification.insertMany(docs);
}

export async function notifyAgencyForCandidate({
  candidate,
  title,
  message,
  type = 'stage_change',
  actionUrl = '/agency/candidates',
}) {
  if (!candidate || candidate.source !== 'Agency' || !candidate.agencyRef) return null;
  const agency = await Agency.findById(candidate.agencyRef).select('userRef');
  if (!agency?.userRef) return null;
  return notifyUser({
    recipientUserRef: agency.userRef,
    recipientRole: ROLES.AGENCY,
    title,
    message,
    type,
    relatedCandidateRef: candidate._id,
    relatedEntityType: 'Candidate',
    relatedEntityId: candidate._id,
    actionUrl,
  });
}

export async function notifyReferrerForCandidate({
  candidate,
  title,
  message,
  type = 'stage_change',
  actionUrl = '/employee/referrals',
}) {
  if (!candidate || candidate.source !== 'Employee Referral' || !candidate.referredByUserRef) {
    return null;
  }
  return notifyUser({
    recipientUserRef: candidate.referredByUserRef,
    recipientRole: ROLES.EMPLOYEE,
    title,
    message,
    type,
    relatedCandidateRef: candidate._id,
    relatedEntityType: 'Candidate',
    relatedEntityId: candidate._id,
    actionUrl,
  });
}
