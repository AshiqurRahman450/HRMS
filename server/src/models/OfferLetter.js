import mongoose from 'mongoose';
import { OFFER_STATUSES } from '../config/constants.js';

const salaryStructureSchema = new mongoose.Schema(
  {
    basic: { type: Number, default: 0 },
    hra: { type: Number, default: 0 },
    specialAllowance: { type: Number, default: 0 },
    conveyance: { type: Number, default: 0 },
    medical: { type: Number, default: 0 },
    pfEmployer: { type: Number, default: 0 },
    pfEmployee: { type: Number, default: 0 },
    professionalTax: { type: Number, default: 0 },
    grossMonthly: { type: Number, default: 0 },
    netMonthly: { type: Number, default: 0 },
    annualCtc: { type: Number, default: 0 },
  },
  { _id: false }
);

const offerLetterSchema = new mongoose.Schema(
  {
    offerNumber: { type: String, required: true, unique: true, index: true },
    candidateRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', required: true, index: true },
    candidateId: { type: String, required: true, index: true },
    candidateName: { type: String, required: true },
    candidateSalutation: { type: String, default: 'Mr./Ms.' },
    candidateEmail: { type: String, required: true },
    designation: { type: String, required: true },
    department: { type: String, required: true },
    jobLocation: { type: String, required: true, default: 'Chennai' },
    interviewDate: { type: Date, default: null },
    offerDate: { type: Date, default: Date.now },
    dateOfJoining: { type: Date, required: true },
    acceptanceDeadline: { type: Date, required: true },
    employmentType: {
      type: String,
      enum: ['Permanent', 'Contract', 'Probationary', 'Intern'],
      default: 'Permanent',
    },
    probationPeriod: { type: String, default: '6 Months' },
    salaryStructure: { type: salaryStructureSchema, default: () => ({}) },
    ctc: { type: Number, required: true, default: 0 },
    termsAndConditions: [{ type: String }],
    checklistItems: [{ type: String }],
    importantNotes: [{ type: String }],
    signatoryName: { type: String, default: 'JAISON MANICKAM, R' },
    signatoryDesignation: { type: String, default: 'HUMAN RESOURCES' },
    customIntroText: { type: String, default: '' },
    status: {
      type: String,
      enum: OFFER_STATUSES,
      default: 'Draft',
      index: true,
    },
    version: { type: Number, default: 1 },
    pdfPath: { type: String, default: '' },
    pdfUrl: { type: String, default: '' },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    approvedAt: { type: Date, default: null },
    emailDeliveryStatus: {
      type: String,
      enum: ['Not Sent', 'Queued', 'Sent', 'Simulated', 'Failed'],
      default: 'Not Sent',
    },
    emailSentAt: { type: Date, default: null },
    emailLogRef: { type: mongoose.Schema.Types.ObjectId, ref: 'EmailLog', default: null },
    candidateAcceptedAt: { type: Date, default: null },
    candidateResponseRemarks: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export default mongoose.model('OfferLetter', offerLetterSchema);
