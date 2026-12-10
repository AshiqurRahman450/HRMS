import mongoose from 'mongoose';
import {
  DEFAULT_DEPARTMENTS,
  DEFAULT_EMAIL_TEMPLATES,
  DEFAULT_OFFER_CHECKLIST,
  DEFAULT_OFFER_IMPORTANT_NOTES,
  DEFAULT_OFFER_TERMS,
  DEFAULT_ONBOARDING_DOCUMENTS,
} from '../config/constants.js';

const emailTemplateSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    name: { type: String, required: true },
    subject: { type: String, required: true },
    body: { type: String, required: true },
    variables: [{ type: String }],
  },
  { _id: false }
);

const companySettingsSchema = new mongoose.Schema(
  {
    singletonKey: { type: String, default: 'ALPHA_ELEVATORS_MAIN', unique: true },
    companyName: { type: String, default: 'ALPHA ELEVATORS' },
    legalName: { type: String, default: 'RANALPHA ELEVATORS PRIVATE LIMITED' },
    address: { type: String, default: '99, A-Block, Annanagar, Anna Nagar East, Chennai 600 102.' },
    website: { type: String, default: 'www.alphaelevators.in' },
    email: { type: String, default: 'info@alphaelevators.in' },
    phone: { type: String, default: '+91 8015129224' },
    gstin: { type: String, default: '33AAOCR4869B1Z7' },
    cin: { type: String, default: 'U46593TN2025PTC178816' },
    logoLightUrl: { type: String, default: '/uploads/branding/alpha-logo-light.png' },
    logoDarkUrl: { type: String, default: '/uploads/branding/alpha-logo-dark.png' },
    signatoryName: { type: String, default: 'JAISON MANICKAM, R' },
    signatoryDesignation: { type: String, default: 'HUMAN RESOURCES' },
    offerLetterTemplate: {
      referencePrefix: { type: String, default: 'AE:HRD:OL' },
      defaultProbationPeriod: { type: String, default: '6 Months' },
      defaultJobLocation: { type: String, default: 'Chennai' },
      compensationParagraph: {
        type: String,
        default:
          'Pertaining to your compensation and benefits, a detailed standard break-up along with your entitlements is enclosed below and shall also be handed over to you post completion of your joining and induction.',
      },
      termsAndConditions: { type: [String], default: DEFAULT_OFFER_TERMS },
      joiningChecklist: { type: [String], default: DEFAULT_OFFER_CHECKLIST },
      importantNotes: { type: [String], default: DEFAULT_OFFER_IMPORTANT_NOTES },
    },
    emailTemplates: { type: [emailTemplateSchema], default: DEFAULT_EMAIL_TEMPLATES },
    onboardingRequiredDocuments: {
      type: [
        {
          docType: { type: String, required: true },
          label: { type: String, required: true },
          description: { type: String, default: '' },
          required: { type: Boolean, default: true },
        },
      ],
      default: DEFAULT_ONBOARDING_DOCUMENTS,
    },
    onboardingCustomFields: {
      type: [
        {
          fieldKey: { type: String, required: true },
          label: { type: String, required: true },
          required: { type: Boolean, default: false },
        },
      ],
      default: [
        { fieldKey: 'uanNumber', label: 'Previous PF / UAN Number (if any)', required: false },
        { fieldKey: 'esicNumber', label: 'ESIC Number (if applicable)', required: false },
      ],
    },
    referralPolicy: {
      enabled: { type: Boolean, default: true },
      rewardAmount: { type: Number, default: 10000 },
      currency: { type: String, default: 'INR' },
      payoutCondition: {
        type: String,
        default: 'Eligible upon candidate completing onboarding and 90 days of continuous employment.',
      },
    },
    departments: { type: [String], default: DEFAULT_DEPARTMENTS },
    interviewNotificationsEnabled: { type: Boolean, default: true },
    joiningReminderDaysBefore: { type: Number, default: 2, min: 1, max: 14 },
    onboardingLinkValidityDays: { type: Number, default: 7, min: 1, max: 30 },
  },
  { timestamps: true }
);

export default mongoose.model('CompanySettings', companySettingsSchema);
