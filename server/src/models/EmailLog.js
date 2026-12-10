import mongoose from 'mongoose';

const emailLogSchema = new mongoose.Schema(
  {
    to: { type: String, required: true, index: true },
    cc: { type: String, default: '' },
    subject: { type: String, required: true },
    templateKey: { type: String, default: 'custom', index: true },
    htmlBody: { type: String, required: true },
    attachments: [
      {
        filename: String,
        path: String,
      },
    ],
    status: {
      type: String,
      enum: ['Queued', 'Sent', 'Simulated', 'Failed'],
      default: 'Queued',
      index: true,
    },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 3 },
    lastError: { type: String, default: '' },
    messageId: { type: String, default: '' },
    previewUrl: { type: String, default: '' },
    nextRetryAt: { type: Date, default: null, index: true },
    sentAt: { type: Date, default: null },
    relatedCandidateRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', default: null },
    triggeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export default mongoose.model('EmailLog', emailLogSchema);
