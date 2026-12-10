import { useEffect, useState } from 'react';
import { Save, Upload, Building, FileText, Mail, ClipboardList, Plus, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { BrandLogo, LoadingSpinner, PageHeader } from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../utils/formatters';

export default function SettingsPage() {
  const { refreshBranding } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState('company');
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedTplKey, setSelectedTplKey] = useState('offer_letter');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/settings');
      setSettings(res.data.data);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await api.put('/settings', settings);
      setSettings(res.data.data);
      await refreshBranding();
      toast.success('System settings saved successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (variant, file) => {
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('logo', file);
      fd.append('variant', variant);
      const res = await api.post('/settings/logo', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSettings(res.data.data);
      await refreshBranding();
      toast.success(`Updated ${variant} Alpha Elevators logo.`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading || !settings) return <LoadingSpinner label="Loading system settings..." />;

  const activeEmailTemplate = settings.emailTemplates?.find((t) => t.key === selectedTplKey);

  const updateEmailTemplateField = (field, value) => {
    setSettings({
      ...settings,
      emailTemplates: settings.emailTemplates.map((t) =>
        t.key === selectedTplKey ? { ...t, [field]: value } : t
      ),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings & Templates"
        subtitle="Configure Alpha Elevators branding, offer letter PDF template, email templates, onboarding checklist, and referral policy"
        actions={
          <button onClick={handleSave} disabled={saving} className="btn-primary">
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save All Changes'}
          </button>
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'company', label: 'Company & Branding', icon: Building },
          { key: 'offer', label: 'Offer Letter Template', icon: FileText },
          { key: 'email', label: 'Email Templates (9)', icon: Mail },
          { key: 'onboarding', label: 'Onboarding & Referrals', icon: ClipboardList },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 border ${
                tab === t.key ? 'bg-navy-800 text-white border-navy-800' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Company & Branding */}
      {tab === 'company' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="card p-6 lg:col-span-2 space-y-4">
            <h3 className="text-base font-bold text-navy-900">Corporate & Authorized Signatory Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-text">Company Display Name</label>
                <input
                  value={settings.companyName}
                  onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Legal Entity Name</label>
                <input
                  value={settings.legalName}
                  onChange={(e) => setSettings({ ...settings, legalName: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label-text">Registered Address (Shown on Offer PDF Footer)</label>
                <input
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Official Website</label>
                <input
                  value={settings.website}
                  onChange={(e) => setSettings({ ...settings, website: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Official Email</label>
                <input
                  value={settings.email}
                  onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Contact Phone</label>
                <input
                  value={settings.phone}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">GSTIN</label>
                <input
                  value={settings.gstin}
                  onChange={(e) => setSettings({ ...settings, gstin: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">CIN</label>
                <input
                  value={settings.cin}
                  onChange={(e) => setSettings({ ...settings, cin: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Default Authorized Signatory Name</label>
                <input
                  value={settings.signatoryName}
                  onChange={(e) => setSettings({ ...settings, signatoryName: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Signatory Designation</label>
                <input
                  value={settings.signatoryDesignation}
                  onChange={(e) => setSettings({ ...settings, signatoryDesignation: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>
          </div>

          {/* Logo Management Card */}
          <div className="card p-6 space-y-5">
            <h3 className="text-base font-bold text-navy-900">Company Logo Assets</h3>
            <div>
              <p className="label-text">Sidebar / Dark Background Logo</p>
              <div className="p-4 rounded-xl bg-navy-800 flex items-center justify-center mb-2">
                <BrandLogo variant="light" className="h-10" />
              </div>
              <label className="btn-secondary w-full text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Replace Dark-BG Logo
                <input
                  type="file"
                  className="hidden"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => handleLogoUpload('light', e.target.files?.[0])}
                />
              </label>
            </div>
            <div>
              <p className="label-text">Document / Offer PDF Logo (Light BG)</p>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center mb-2">
                <BrandLogo variant="dark" className="h-10" />
              </div>
              <label className="btn-secondary w-full text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Replace PDF/Light-BG Logo
                <input
                  type="file"
                  className="hidden"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => handleLogoUpload('dark', e.target.files?.[0])}
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Offer Letter Template */}
      {tab === 'offer' && (
        <div className="card p-6 space-y-5">
          <h3 className="text-base font-bold text-navy-900">Editable Offer Letter PDF Template</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Offer Reference Prefix</label>
              <input
                value={settings.offerLetterTemplate?.referencePrefix || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    offerLetterTemplate: { ...settings.offerLetterTemplate, referencePrefix: e.target.value },
                  })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Default Probation Period</label>
              <input
                value={settings.offerLetterTemplate?.defaultProbationPeriod || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    offerLetterTemplate: { ...settings.offerLetterTemplate, defaultProbationPeriod: e.target.value },
                  })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Default Job Location</label>
              <input
                value={settings.offerLetterTemplate?.defaultJobLocation || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    offerLetterTemplate: { ...settings.offerLetterTemplate, defaultJobLocation: e.target.value },
                  })
                }
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="label-text">Compensation Paragraph</label>
            <textarea
              rows={2}
              value={settings.offerLetterTemplate?.compensationParagraph || ''}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  offerLetterTemplate: { ...settings.offerLetterTemplate, compensationParagraph: e.target.value },
                })
              }
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">Terms & Conditions Paragraphs (One per line)</label>
            <textarea
              rows={4}
              value={(settings.offerLetterTemplate?.termsAndConditions || []).join('\n')}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  offerLetterTemplate: {
                    ...settings.offerLetterTemplate,
                    termsAndConditions: e.target.value.split('\n').filter((l) => l.trim()),
                  },
                })
              }
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">Page 2 — Joining Documents Checklist (One item per line)</label>
            <textarea
              rows={8}
              value={(settings.offerLetterTemplate?.joiningChecklist || []).join('\n')}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  offerLetterTemplate: {
                    ...settings.offerLetterTemplate,
                    joiningChecklist: e.target.value.split('\n').filter((l) => l.trim()),
                  },
                })
              }
              className="input-field font-mono text-xs"
            />
          </div>

          <div>
            <label className="label-text">Page 2 — Important Notes Box (One note per line)</label>
            <textarea
              rows={4}
              value={(settings.offerLetterTemplate?.importantNotes || []).join('\n')}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  offerLetterTemplate: {
                    ...settings.offerLetterTemplate,
                    importantNotes: e.target.value.split('\n').filter((l) => l.trim()),
                  },
                })
              }
              className="input-field text-xs"
            />
          </div>
        </div>
      )}

      {/* Tab 3: Email Templates */}
      {tab === 'email' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="card p-3 lg:col-span-4 space-y-1">
            {(settings.emailTemplates || []).map((t) => (
              <button
                key={t.key}
                onClick={() => setSelectedTplKey(t.key)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                  selectedTplKey === t.key
                    ? 'bg-navy-800 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>

          <div className="card p-6 lg:col-span-8 space-y-4">
            {activeEmailTemplate && (
              <>
                <h3 className="text-base font-bold text-navy-900">{activeEmailTemplate.name}</h3>
                <div>
                  <label className="label-text">Email Subject</label>
                  <input
                    value={activeEmailTemplate.subject}
                    onChange={(e) => updateEmailTemplateField('subject', e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">HTML Email Body</label>
                  <textarea
                    rows={10}
                    value={activeEmailTemplate.body}
                    onChange={(e) => updateEmailTemplateField('body', e.target.value)}
                    className="input-field font-mono text-xs"
                  />
                </div>
                <div>
                  <p className="label-text">Available Merge Variables</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(activeEmailTemplate.variables || []).map((v) => (
                      <span key={v} className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-mono text-xs">
                        {`{{${v}}}`}
                      </span>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Onboarding Documents, Reminder & Referral Policy */}
      {tab === 'onboarding' && (
        <div className="space-y-6">
          <div className="card p-6 space-y-4">
            <h3 className="text-base font-bold text-navy-900">Automation & Referral Policy</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="label-text">Joining Reminder Lead Days</label>
                <input
                  type="number"
                  min={1}
                  max={14}
                  value={settings.joiningReminderDaysBefore}
                  onChange={(e) => setSettings({ ...settings, joiningReminderDaysBefore: Number(e.target.value) })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Onboarding Link Validity (Days)</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={settings.onboardingLinkValidityDays}
                  onChange={(e) => setSettings({ ...settings, onboardingLinkValidityDays: Number(e.target.value) })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Referral Reward Amount (INR)</label>
                <input
                  type="number"
                  value={settings.referralPolicy?.rewardAmount || 0}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      referralPolicy: { ...settings.referralPolicy, rewardAmount: Number(e.target.value) },
                    })
                  }
                  className="input-field"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(settings.interviewNotificationsEnabled)}
                onChange={(e) => setSettings({ ...settings, interviewNotificationsEnabled: e.target.checked })}
              />
              Automatically send interview invitation & rescheduling emails
            </label>
          </div>

          <div className="card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-navy-900">Configurable Onboarding Documents</h3>
              <button
                type="button"
                onClick={() =>
                  setSettings({
                    ...settings,
                    onboardingRequiredDocuments: [
                      ...(settings.onboardingRequiredDocuments || []),
                      { docType: `custom_${Date.now()}`, label: 'New Document', description: '', required: false },
                    ],
                  })
                }
                className="btn-secondary text-xs py-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Document
              </button>
            </div>
            <div className="space-y-2.5">
              {(settings.onboardingRequiredDocuments || []).map((d, idx) => (
                <div key={d.docType + idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <input
                    value={d.label}
                    onChange={(e) => {
                      const next = [...settings.onboardingRequiredDocuments];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setSettings({ ...settings, onboardingRequiredDocuments: next });
                    }}
                    className="input-field sm:col-span-4 py-1.5"
                  />
                  <input
                    value={d.description || ''}
                    placeholder="Instructions for candidate..."
                    onChange={(e) => {
                      const next = [...settings.onboardingRequiredDocuments];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setSettings({ ...settings, onboardingRequiredDocuments: next });
                    }}
                    className="input-field sm:col-span-5 py-1.5"
                  />
                  <label className="sm:col-span-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 justify-center">
                    <input
                      type="checkbox"
                      checked={Boolean(d.required)}
                      onChange={(e) => {
                        const next = [...settings.onboardingRequiredDocuments];
                        next[idx] = { ...next[idx], required: e.target.checked };
                        setSettings({ ...settings, onboardingRequiredDocuments: next });
                      }}
                    />
                    Required
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings({
                        ...settings,
                        onboardingRequiredDocuments: settings.onboardingRequiredDocuments.filter((_, i) => i !== idx),
                      })
                    }
                    className="sm:col-span-1 p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg justify-self-end"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
