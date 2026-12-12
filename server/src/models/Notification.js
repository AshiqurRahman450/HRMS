import mongoose from 'mongoose';
import { ROLES } from '../config/constants.js';

const notificationSchema = new mongoose.Schema(
  {
    recipientUserRef: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    recipientRole: { type: String, enum: Object.values(ROLES), required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: [
        'new_candidate',
        'agency_submission',
        'employee_referral',
        'screening_update',
        'stage_change',
        'interview_scheduled',
        'candidate_shortlisted',
        'candidate_selected',
        'offer_sent',
        'joining_reminder',
        'candidate_joined',
        'onboarding_submitted',
        'onboarding_completed',
        'employee_idea_submitted',
        'employee_idea_response',
        'employee_idea_followup',
        'employee_idea_management',
        'magazine_published',
        'general',
      ],
      default: 'general',
    },
    relatedCandidateRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', default: null },
    relatedEntityType: { type: String, default: '' },
    relatedEntityId: { type: String, default: '' },
    actionUrl: { type: String, default: '' },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

notificationSchema.index({ recipientUserRef: 1, isRead: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
