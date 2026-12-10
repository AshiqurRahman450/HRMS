import mongoose from 'mongoose';
import { ONBOARDING_STATUSES } from '../config/constants.js';

const onboardingDocSchema = new mongoose.Schema(
  {
    docType: { type: String, required: true },
    label: { type: String, required: true },
    description: { type: String, default: '' },
    required: { type: Boolean, default: true },
    fileUrl: { type: String, default: '' },
    originalName: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    size: { type: Number, default: 0 },
    uploadedAt: { type: Date, default: null },
    verificationStatus: {
      type: String,
      enum: ['Not Uploaded', 'Pending', 'Verified', 'Rejected'],
      default: 'Not Uploaded',
    },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    verifiedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: '' },
  },
  { _id: true }
);

const onboardingSchema = new mongoose.Schema(
  {
    candidateRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', required: true, unique: true, index: true },
    candidateId: { type: String, required: true, index: true },
    secureToken: { type: String, required: true, unique: true, index: true },
    tokenExpiresAt: { type: Date, required: true },
    linkSentAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ONBOARDING_STATUSES,
      default: 'Link Sent',
      index: true,
    },
    progressPercentage: { type: Number, default: 0, min: 0, max: 100 },
    personalInfo: {
      fullName: { type: String, default: '' },
      dob: { type: Date, default: null },
      gender: { type: String, default: '' },
      mobile: { type: String, default: '' },
      email: { type: String, default: '' },
      permanentAddress: { type: String, default: '' },
      currentAddress: { type: String, default: '' },
      emergencyContactName: { type: String, default: '' },
      emergencyContactPhone: { type: String, default: '' },
      bloodGroup: { type: String, default: '' },
    },
    employmentInfo: {
      designation: { type: String, default: '' },
      department: { type: String, default: '' },
      reportingManager: { type: String, default: '' },
      dateOfJoining: { type: Date, default: null },
      employmentType: { type: String, default: 'Permanent' },
      workLocation: { type: String, default: 'Chennai' },
      salaryDetails: {
        basic: { type: Number, default: 0 },
        hra: { type: Number, default: 0 },
        specialAllowance: { type: Number, default: 0 },
        conveyance: { type: Number, default: 0 },
        medical: { type: Number, default: 0 },
        grossMonthly: { type: Number, default: 0 },
        annualCtc: { type: Number, default: 0 },
      },
    },
    bankDetails: {
      accountHolderName: { type: String, default: '' },
      bankName: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      ifscCode: { type: String, default: '' },
      branchName: { type: String, default: '' },
    },
    customFields: { type: Map, of: String, default: {} },
    documents: [onboardingDocSchema],
    submittedAt: { type: Date, default: null },
    hrNotes: { type: String, default: '' },
    hrApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    hrApprovedAt: { type: Date, default: null },
    employeeRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
    employeeIdGenerated: { type: String, default: null },
    initiatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Onboarding', onboardingSchema);
