import mongoose from 'mongoose';
import { CANDIDATE_SOURCES, PIPELINE_STAGES, JOINING_STATUSES } from '../config/constants.js';

const candidateSchema = new mongoose.Schema(
  {
    candidateId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
      default: undefined,
    },
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true, index: true },
    normalizedMobile: { type: String, required: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    location: { type: String, required: true, trim: true },
    qualification: { type: String, required: true, trim: true },
    experience: { type: Number, default: 0, min: 0 },
    currentCompany: { type: String, trim: true, default: '' },
    currentSalary: { type: Number, default: 0 },
    expectedSalary: { type: Number, default: 0 },
    jobId: { type: String, trim: true, default: '', index: true },
    applyingPosition: { type: String, required: true, trim: true, index: true },
    department: { type: String, required: true, trim: true, index: true },
    resume: {
      url: { type: String, default: '' },
      originalName: { type: String, default: '' },
      mimeType: { type: String, default: '' },
      size: { type: Number, default: 0 },
      storageProvider: { type: String, default: 'local' },
      publicId: { type: String, default: '' },
    },
    source: {
      type: String,
      enum: CANDIDATE_SOURCES,
      required: true,
      index: true,
    },
    agencyRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Agency', default: null, index: true },
    agencyName: { type: String, default: '' },
    referredByEmployeeRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null, index: true },
    referredByUserRef: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    referredByName: { type: String, default: '' },
    applicationDate: { type: Date, default: Date.now, index: true },
    currentStage: {
      type: String,
      enum: PIPELINE_STAGES,
      default: 'New Application',
      index: true,
    },
    hrRemarks: { type: String, default: '' },
    isDuplicateFlagged: { type: Boolean, default: false, index: true },
    duplicateOfCandidateRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', default: null },
    duplicateResolution: {
      type: String,
      enum: ['None', 'Pending Review', 'Merged', 'Approved Separate', 'Dismissed'],
      default: 'None',
    },
    duplicateResolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    duplicateResolvedAt: { type: Date, default: null },
    duplicateResolutionNotes: { type: String, default: '' },
    joiningDate: { type: Date, default: null },
    joiningStatus: {
      type: String,
      enum: JOINING_STATUSES,
      default: 'Pending',
    },
    joiningRemarks: { type: String, default: '' },
    actualJoinedAt: { type: Date, default: null },
    convertedEmployeeRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
    convertedEmployeeId: { type: String, default: null },
    onboardingApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    onboardingApprovedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

candidateSchema.index({ name: 'text', email: 'text', applyingPosition: 'text', candidateId: 'text' });

export default mongoose.model('Candidate', candidateSchema);
