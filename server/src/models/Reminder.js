import mongoose from 'mongoose';
import { REMINDER_HR_ACTIONS } from '../config/constants.js';

const reminderSchema = new mongoose.Schema(
  {
    uniqueKey: { type: String, required: true, unique: true, index: true },
    type: { type: String, enum: ['JOINING_2_DAY'], default: 'JOINING_2_DAY' },
    candidateRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', required: true, index: true },
    candidateId: { type: String, default: '' },
    candidateName: { type: String, required: true },
    offerLetterRef: { type: mongoose.Schema.Types.ObjectId, ref: 'OfferLetter', default: null },
    joiningDate: { type: Date, required: true, index: true },
    scheduledFor: { type: Date, required: true, index: true },
    status: {
      type: String,
      enum: ['Scheduled', 'Sent', 'Actioned', 'Cancelled', 'Superseded'],
      default: 'Scheduled',
      index: true,
    },
    sentAt: { type: Date, default: null },
    hrAction: {
      type: String,
      enum: REMINDER_HR_ACTIONS,
      default: 'None',
    },
    hrActionBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    hrActionAt: { type: Date, default: null },
    hrActionNotes: { type: String, default: '' },
    rescheduledJoiningDate: { type: Date, default: null },
    executionHistory: [
      {
        executedAt: { type: Date, default: Date.now },
        outcome: { type: String, required: true },
        message: { type: String, default: '' },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model('Reminder', reminderSchema);
