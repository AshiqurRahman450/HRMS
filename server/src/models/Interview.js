import mongoose from 'mongoose';
import { INTERVIEW_MODES, INTERVIEW_RESULTS } from '../config/constants.js';

const interviewSchema = new mongoose.Schema(
  {
    candidateRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', required: true, index: true },
    candidateId: { type: String, default: '' },
    candidateName: { type: String, required: true },
    position: { type: String, required: true },
    round: { type: String, required: true, trim: true },
    roundNumber: { type: Number, default: 1 },
    interviewDate: { type: Date, required: true, index: true },
    interviewTime: { type: String, required: true, trim: true },
    mode: { type: String, enum: INTERVIEW_MODES, default: 'In-Person' },
    locationOrLink: { type: String, required: true, trim: true },
    interviewerName: { type: String, required: true, trim: true },
    interviewerDesignation: { type: String, required: true, trim: true },
    remarks: { type: String, default: '' },
    technicalRating: { type: Number, min: 0, max: 5, default: 0 },
    communicationRating: { type: Number, min: 0, max: 5, default: 0 },
    overallRating: { type: Number, min: 0, max: 5, default: 0 },
    result: { type: String, enum: INTERVIEW_RESULTS, default: 'Pending', index: true },
    shareFeedbackWithAgency: { type: Boolean, default: true },
    emailNotificationSent: { type: Boolean, default: false },
    scheduledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Interview', interviewSchema);
