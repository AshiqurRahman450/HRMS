import mongoose from 'mongoose';
import { PIPELINE_STAGES } from '../config/constants.js';

const referralSchema = new mongoose.Schema(
  {
    candidateRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', required: true, unique: true, index: true },
    employeeRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null, index: true },
    referredByUserRef: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    referredByName: { type: String, required: true },
    candidateName: { type: String, required: true },
    candidateId: { type: String, default: null },
    candidateEmail: { type: String, required: true },
    candidateMobile: { type: String, required: true },
    applyingPosition: { type: String, required: true },
    department: { type: String, required: true },
    currentStage: { type: String, enum: PIPELINE_STAGES, default: 'New Application' },
    rewardEligible: { type: Boolean, default: false },
    rewardAmount: { type: Number, default: 0 },
    rewardStatus: {
      type: String,
      enum: ['Not Eligible', 'Pending', 'Approved', 'Paid'],
      default: 'Not Eligible',
    },
    rewardNotes: { type: String, default: '' },
    rewardUpdatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    rewardUpdatedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Referral', referralSchema);
