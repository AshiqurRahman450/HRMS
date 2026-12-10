import mongoose from 'mongoose';
import { PIPELINE_STAGES } from '../config/constants.js';

const candidateStageHistorySchema = new mongoose.Schema(
  {
    candidateRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', required: true, index: true },
    candidateId: { type: String, default: null },
    previousStage: { type: String, default: null },
    newStage: { type: String, enum: PIPELINE_STAGES, required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedByName: { type: String, default: 'System' },
    updatedByRole: { type: String, default: 'system' },
    remarks: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    changedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export default mongoose.model('CandidateStageHistory', candidateStageHistorySchema);
