import mongoose from 'mongoose';

const magazineSectionSchema = new mongoose.Schema(
  {
    kicker: { type: String, trim: true, default: 'FEATURE' },
    heading: { type: String, required: true, trim: true },
    body: { type: String, trim: true, default: '' },
    bullets: { type: [String], default: [] },
    accent: { type: String, default: 'teal' },
  },
  { _id: false }
);

const magazineHighlightSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: '' },
    value: { type: String, trim: true, default: '' },
    detail: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const magazineReactionSchema = new mongoose.Schema(
  {
    userRef: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['clap', 'fire', 'bulb', 'heart'], required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const magazineIssueSchema = new mongoose.Schema(
  {
    issueCode: { type: String, required: true, unique: true, index: true },
    issueNumber: { type: Number, required: true, index: true },
    editionLabel: { type: String, trim: true, default: '' },

    // Source Management Meeting Info
    meetingTitle: { type: String, trim: true, default: 'Management & Leadership Meeting' },
    meetingDate: { type: Date, default: Date.now },
    attendees: { type: String, trim: true, default: '' },
    rawContent: { type: String, required: true },

    // Auto-Generated (and HR-Editable) Magazine Layout Content
    headline: { type: String, required: true, trim: true },
    subheadline: { type: String, trim: true, default: '' },
    coverTag: { type: String, trim: true, default: 'MANAGEMENT DIGEST' },
    theme: {
      type: String,
      enum: ['navy-executive', 'teal-innovation', 'amber-leadership', 'editorial-classic'],
      default: 'navy-executive',
    },
    coverImageUrl: { type: String, default: '' },
    coverImagePath: { type: String, default: '' },
    executiveSummary: { type: String, trim: true, default: '' },
    pullQuote: {
      text: { type: String, trim: true, default: '' },
      attribution: { type: String, trim: true, default: 'Alpha Elevators Leadership' },
    },
    highlights: { type: [magazineHighlightSchema], default: [] },
    sections: { type: [magazineSectionSchema], default: [] },
    keyTakeaways: { type: [String], default: [] },
    shoutouts: { type: [String], default: [] },
    readingTimeMinutes: { type: Number, default: 2 },

    // Publishing & Engagement
    status: {
      type: String,
      enum: ['Draft', 'Published'],
      default: 'Draft',
      index: true,
    },
    publishedAt: { type: Date, default: null, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    createdByName: { type: String, default: '' },
    publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    publishedByName: { type: String, default: '' },
    notifiedEmployeesCount: { type: Number, default: 0 },

    views: { type: Number, default: 0 },
    viewedByUserIds: { type: [mongoose.Schema.Types.ObjectId], default: [] },
    reactions: { type: [magazineReactionSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model('MagazineIssue', magazineIssueSchema);
