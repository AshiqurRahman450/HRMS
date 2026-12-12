import mongoose from 'mongoose';

const ideaResponseSchema = new mongoose.Schema(
  {
    message: { type: String, required: true, trim: true },
    statusAtResponse: { type: String, default: '' },
    respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    respondedByName: { type: String, required: true },
    respondedByRole: { type: String, enum: ['hr', 'employee'], required: true },
    isManagementUpdate: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const voiceNoteSchema = new mongoose.Schema(
  {
    url: { type: String, default: '' },
    filePath: { type: String, default: '' },
    originalName: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    size: { type: Number, default: 0 },
    durationSeconds: { type: Number, default: 0 },
    storageProvider: { type: String, enum: ['local', 'cloudinary', ''], default: '' },
    publicId: { type: String, default: '' },
    uploadedAt: { type: Date, default: null },
  },
  { _id: false }
);

const employeeIdeaSchema = new mongoose.Schema(
  {
    ideaCode: { type: String, required: true, unique: true, index: true },

    // Submitting Employee Details
    submittedByUserRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    employeeRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
    employeeId: { type: String, default: '' },
    employeeName: { type: String, required: true, trim: true },
    employeeEmail: { type: String, required: true, lowercase: true, trim: true },
    department: { type: String, default: '' },
    designation: { type: String, default: '' },

    // Idea Content (Written Note and/or Voice Note)
    title: { type: String, required: true, trim: true, maxlength: 180 },
    ideaType: {
      type: String,
      enum: ['Innovative Idea', 'Crazy / Bold Idea', 'Process Improvement', 'Customer Delight'],
      default: 'Innovative Idea',
      index: true,
    },
    category: {
      type: String,
      enum: [
        'Product & Engineering',
        'Operations & Field Service',
        'Customer Experience',
        'Workplace & Culture',
        'Sales & Growth',
        'Cost Saving & Efficiency',
        'Safety & Quality',
        'Moonshot / Crazy Idea',
        'Other',
      ],
      default: 'Product & Engineering',
      index: true,
    },
    noteText: { type: String, trim: true, default: '' },
    expectedImpact: { type: String, trim: true, default: '' },
    voiceNote: { type: voiceNoteSchema, default: () => ({}) },

    // Workflow Status
    status: {
      type: String,
      enum: [
        'Submitted',
        'Under HR Review',
        'HR Responded',
        'Shared with Management',
        'Approved / Implemented',
        'Not Selected',
      ],
      default: 'Submitted',
      index: true,
    },

    // Latest HR Response Summary + Full Thread
    hrResponse: { type: String, trim: true, default: '' },
    hrRespondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    hrRespondedByName: { type: String, default: '' },
    hrRespondedAt: { type: Date, default: null },
    responses: { type: [ideaResponseSchema], default: [] },

    // Management Escalation & Sharing
    sharedWithManagement: { type: Boolean, default: false, index: true },
    managementSharedAt: { type: Date, default: null },
    managementSharedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    managementSharedByName: { type: String, default: '' },
    managementRecipientNames: { type: String, trim: true, default: '' },
    managementRecipientEmails: { type: String, trim: true, default: '' },
    managementShareNote: { type: String, trim: true, default: '' },
    managementEmailSent: { type: Boolean, default: false },
    managementEmailStatus: { type: String, default: '' },
    managementDecision: {
      type: String,
      enum: [
        'Not Shared',
        'Pending Management Review',
        'Shortlisted by Management',
        'Approved for Implementation',
        'Deferred',
      ],
      default: 'Not Shared',
    },
    managementFeedback: { type: String, trim: true, default: '' },
    managementUpdatedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('EmployeeIdea', employeeIdeaSchema);
