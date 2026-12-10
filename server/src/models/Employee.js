import mongoose from 'mongoose';

const employeeDocumentSchema = new mongoose.Schema(
  {
    docType: { type: String, required: true },
    label: { type: String, required: true },
    fileUrl: { type: String, required: true },
    originalName: { type: String, default: '' },
    verifiedAt: { type: Date, default: null },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { _id: false }
);

const employeeSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, unique: true, index: true },
    candidateIdRef: { type: String, default: null, index: true },
    candidateRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', default: null },
    userRef: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    mobile: { type: String, required: true, trim: true },
    dob: { type: Date, default: null },
    gender: { type: String, enum: ['Male', 'Female', 'Other', 'Prefer not to say', ''], default: '' },
    permanentAddress: { type: String, default: '' },
    currentAddress: { type: String, default: '' },
    emergencyContactName: { type: String, default: '' },
    emergencyContactPhone: { type: String, default: '' },
    designation: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true, index: true },
    reportingManager: { type: String, default: '' },
    dateOfJoining: { type: Date, required: true },
    employmentType: {
      type: String,
      enum: ['Permanent', 'Contract', 'Probationary', 'Intern'],
      default: 'Permanent',
    },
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
    bankDetails: {
      accountHolderName: { type: String, default: '' },
      bankName: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      ifscCode: { type: String, default: '' },
      branchName: { type: String, default: '' },
    },
    documents: [employeeDocumentSchema],
    status: {
      type: String,
      enum: ['Active', 'On Notice', 'Resigned', 'Terminated'],
      default: 'Active',
      index: true,
    },
    onboardingApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    onboardingApprovedAt: { type: Date, default: null },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Employee', employeeSchema);
