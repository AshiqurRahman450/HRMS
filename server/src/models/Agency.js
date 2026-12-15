import mongoose from 'mongoose';

const agencySchema = new mongoose.Schema(
  {
    agencyCode: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    contactPerson: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    gstNumber: { type: String, trim: true, default: '' },
    commissionTerms: { type: String, trim: true, default: 'Standard 8.33% of Annual CTC post 90 days retention' },
    termsDocument: {
      url: { type: String, default: '' },
      filePath: { type: String, default: '' },
      originalName: { type: String, default: '' },
      mimeType: { type: String, default: '' },
      size: { type: Number, default: 0 },
      storageProvider: { type: String, default: 'local' },
      publicId: { type: String, default: '' },
      uploadedAt: { type: Date, default: null },
    },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active', index: true },
    allowSalaryDocumentView: { type: Boolean, default: false },
    portalCredentials: {
      loginEmail: { type: String, default: '' },
      shareablePassword: { type: String, default: '' },
      passwordUpdatedAt: { type: Date, default: null },
      lastSharedAt: { type: Date, default: null },
      lastSharedTo: { type: String, default: '' },
    },
    userRef: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    notes: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Agency', agencySchema);
