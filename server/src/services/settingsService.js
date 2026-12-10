import CompanySettings from '../models/CompanySettings.js';

export async function getCompanySettings() {
  let settings = await CompanySettings.findOne({ singletonKey: 'ALPHA_ELEVATORS_MAIN' });
  if (!settings) {
    settings = await CompanySettings.create({ singletonKey: 'ALPHA_ELEVATORS_MAIN' });
  }
  return settings;
}

export async function updateCompanySettings(updates) {
  const settings = await getCompanySettings();
  const allowedTopFields = [
    'companyName',
    'legalName',
    'address',
    'website',
    'email',
    'phone',
    'gstin',
    'cin',
    'logoLightUrl',
    'logoDarkUrl',
    'signatoryName',
    'signatoryDesignation',
    'offerLetterTemplate',
    'emailTemplates',
    'onboardingRequiredDocuments',
    'onboardingCustomFields',
    'referralPolicy',
    'departments',
    'interviewNotificationsEnabled',
    'joiningReminderDaysBefore',
    'onboardingLinkValidityDays',
  ];

  for (const field of allowedTopFields) {
    if (updates[field] !== undefined) {
      settings[field] = updates[field];
    }
  }
  await settings.save();
  return settings;
}
