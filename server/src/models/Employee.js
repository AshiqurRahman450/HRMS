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

const structuredAddressSchema = new mongoose.Schema(
  {
    address1: { type: String, default: '' },
    address2: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    pinCode: { type: String, default: '' },
  },
  { _id: false }
);

const employeeSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, unique: true, index: true },
    candidateIdRef: { type: String, default: null, index: true },
    candidateRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', default: null },
    userRef: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    // A. Personal & Statutory Details
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    officeEmail: { type: String, lowercase: true, trim: true, default: '' },
    mobile: { type: String, required: true, trim: true },
    mobile2: { type: String, trim: true, default: '' }, // Official Number / Mobile 2
    dob: { type: Date, default: null },
    gender: { type: String, enum: ['Male', 'Female', 'Other', 'Prefer not to say', ''], default: '' },
    bloodGroup: { type: String, trim: true, default: '' },
    maritalStatus: {
      type: String,
      enum: ['Single', 'Married', 'Divorced', 'Widowed', ''],
      default: '',
    },
    panNumber: { type: String, trim: true, uppercase: true, default: '' },
    aadharNumber: { type: String, trim: true, default: '' },
    uanNumber: { type: String, trim: true, default: '' },
    pfNumber: { type: String, trim: true, default: '' },
    esiNumber: { type: String, trim: true, default: '' },
    insuranceNumber: { type: String, trim: true, default: '' },

    // Addresses (flat string + structured EMP Master columns)
    permanentAddress: { type: String, default: '' },
    currentAddress: { type: String, default: '' },
    presentAddressDetails: { type: structuredAddressSchema, default: () => ({}) },
    permanentAddressDetails: { type: structuredAddressSchema, default: () => ({}) },

    // Education & Experience
    education1: { type: String, trim: true, default: '' },
    education2: { type: String, trim: true, default: '' },
    lastWorkingCompany: { type: String, trim: true, default: '' },
    prevTotalExp: { type: String, trim: true, default: '' },
    aeExp: { type: String, trim: true, default: '' },

    // B. Emergency Contact
    emergencyContactName: { type: String, default: '' },
    emergencyContactPhone: { type: String, default: '' },
    emergencyContactRelationship: { type: String, default: '' },

    // C. Family Details
    spouseName: { type: String, trim: true, default: '' },
    spouseDob: { type: Date, default: null },
    dateOfAnniversary: { type: Date, default: null }, // DOA
    kid1Name: { type: String, trim: true, default: '' },
    kid1Dob: { type: Date, default: null },
    kid2Name: { type: String, trim: true, default: '' },
    kid2Dob: { type: Date, default: null },

    // D. Office Use Only & EMP Master HR Fields
    designation: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true, index: true },
    costCode: { type: String, trim: true, default: '' },
    reportingManager: { type: String, default: '' },
    approvedByName: { type: String, trim: true, default: '' },
    dateOfJoining: { type: Date, required: true },
    employmentType: {
      type: String,
      enum: ['Permanent', 'Contract', 'Probationary', 'Intern', 'Trainee'],
      default: 'Permanent',
    },
    workLocation: { type: String, default: 'Chennai' },
    aeDoa: { type: Date, default: null },
    saDate: { type: Date, default: null },
    referralSource: { type: String, trim: true, default: '' },
    catLevel: { type: String, trim: true, default: '' },
    jdId: { type: String, trim: true, default: '' },
    positionId: { type: String, trim: true, default: '' },
    appraiser1: { type: String, trim: true, default: '' },
    appraiser2: { type: String, trim: true, default: '' },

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
