import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Upload,
  FileText,
  AlertTriangle,
  Save,
  Send,
  ShieldCheck,
  User,
  Briefcase,
  Landmark,
  Clock,
} from 'lucide-react';
import api, { resolveFileUrl } from '../../services/api';
import { BrandLogo, LoadingSpinner, StatusBadge } from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate, formatINR, toInputDate } from '../../utils/formatters';

export default function PublicOnboardingPage() {
  const { token } = useParams();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [onboarding, setOnboarding] = useState(null);
  const [customFieldsConfig, setCustomFieldsConfig] = useState([]);
  const [saving, setSaving] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState('');

  const [personalInfo, setPersonalInfo] = useState({
    fullName: '',
    dob: '',
    gender: '',
    mobile: '',
    mobile2: '',
    email: '',
    bloodGroup: '',
    maritalStatus: '',
    panNumber: '',
    aadharNumber: '',
    uanNumber: '',
    education1: '',
    education2: '',
    lastWorkingCompany: '',
    prevTotalExp: '',
    permanentAddress: '',
    currentAddress: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelationship: '',
    spouseName: '',
    spouseDob: '',
    dateOfAnniversary: '',
    kid1Name: '',
    kid1Dob: '',
    kid2Name: '',
    kid2Dob: '',
  });
  const [bankDetails, setBankDetails] = useState({
    accountHolderName: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    branchName: '',
  });
  const [customFields, setCustomFields] = useState({});

  const loadData = async () => {
    try {
      const res = await api.get(`/onboarding/public/${token}`);
      const ob = res.data.data;
      setOnboarding(ob);
      setCustomFieldsConfig(res.data.customFieldsConfig || []);
      setPersonalInfo({
        fullName: ob.personalInfo?.fullName || '',
        dob: toInputDate(ob.personalInfo?.dob),
        gender: ob.personalInfo?.gender || '',
        mobile: ob.personalInfo?.mobile || '',
        mobile2: ob.personalInfo?.mobile2 || '',
        email: ob.personalInfo?.email || '',
        bloodGroup: ob.personalInfo?.bloodGroup || '',
        maritalStatus: ob.personalInfo?.maritalStatus || '',
        panNumber: ob.personalInfo?.panNumber || '',
        aadharNumber: ob.personalInfo?.aadharNumber || '',
        uanNumber: ob.personalInfo?.uanNumber || '',
        education1: ob.personalInfo?.education1 || '',
        education2: ob.personalInfo?.education2 || '',
        lastWorkingCompany: ob.personalInfo?.lastWorkingCompany || '',
        prevTotalExp: ob.personalInfo?.prevTotalExp || '',
        permanentAddress: ob.personalInfo?.permanentAddress || '',
        currentAddress: ob.personalInfo?.currentAddress || '',
        emergencyContactName: ob.personalInfo?.emergencyContactName || '',
        emergencyContactPhone: ob.personalInfo?.emergencyContactPhone || '',
        emergencyContactRelationship: ob.personalInfo?.emergencyContactRelationship || '',
        spouseName: ob.personalInfo?.spouseName || '',
        spouseDob: toInputDate(ob.personalInfo?.spouseDob),
        dateOfAnniversary: toInputDate(ob.personalInfo?.dateOfAnniversary),
        kid1Name: ob.personalInfo?.kid1Name || '',
        kid1Dob: toInputDate(ob.personalInfo?.kid1Dob),
        kid2Name: ob.personalInfo?.kid2Name || '',
        kid2Dob: toInputDate(ob.personalInfo?.kid2Dob),
      });
      setBankDetails({
        accountHolderName: ob.bankDetails?.accountHolderName || ob.personalInfo?.fullName || '',
        bankName: ob.bankDetails?.bankName || '',
        accountNumber: ob.bankDetails?.accountNumber || '',
        ifscCode: ob.bankDetails?.ifscCode || '',
        branchName: ob.bankDetails?.branchName || '',
      });
      setCustomFields(ob.customFields || {});
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to open onboarding form.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  const handleSave = async (submit = false) => {
    setSaving(true);
    try {
      const res = await api.put(`/onboarding/public/${token}`, {
        personalInfo,
        bankDetails,
        customFields,
        submit,
      });
      setOnboarding(res.data.data);
      toast.success(res.data.message);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDocUpload = async (docType, file) => {
    if (!file) return;
    setUploadingDoc(docType);
    try {
      const fd = new FormData();
      fd.append('document', file);
      const res = await api.post(`/onboarding/public/${token}/documents/${docType}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setOnboarding(res.data.data);
      toast.success(res.data.message);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUploadingDoc('');
    }
  };

  const isLocked = ['Approved', 'Completed'].includes(onboarding?.status);

  return (
    <div className="min-h-screen bg-[#f4f6f9]">
      {/* Header */}
      <header className="bg-navy-800 text-white border-b-4 border-tealbrand-500">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BrandLogo variant="light" className="h-9" />
            <div className="h-7 w-px bg-white/20 hidden sm:block" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-tealbrand-400">Digital Employee Onboarding</p>
              <p className="text-xs text-slate-300">RANALPHA ELEVATORS PRIVATE LIMITED</p>
            </div>
          </div>
          {onboarding && (
            <div className="flex items-center gap-3 text-xs">
              <span className="px-3 py-1 rounded-full bg-white/10 font-mono font-bold text-tealbrand-400">
                {onboarding.candidateId}
              </span>
              <StatusBadge status={onboarding.status} />
            </div>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {loading ? (
          <LoadingSpinner label="Loading secure onboarding portal..." />
        ) : error ? (
          <div className="card p-10 text-center max-w-lg mx-auto">
            <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-navy-900">Onboarding Link Unavailable</h2>
            <p className="text-sm text-slate-600 mt-2">{error}</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Progress Banner */}
            <div className="card p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                <div>
                  <h1 className="text-lg font-bold text-navy-900">
                    Welcome aboard, {onboarding.personalInfo?.fullName || 'New Joiner'}!
                  </h1>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                    <Clock className="w-3.5 h-3.5" />
                    Secure link valid until {formatDate(onboarding.tokenExpiresAt)}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold text-navy-900">{onboarding.progressPercentage || 0}% Complete</span>
                  <p className="text-[11px] text-slate-500">Complete all required fields & uploads</p>
                </div>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-navy-800 to-tealbrand-500 transition-all duration-500"
                  style={{ width: `${onboarding.progressPercentage || 0}%` }}
                />
              </div>

              {onboarding.status === 'Completed' && (
                <div className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-900">
                  <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0" />
                  <div className="text-sm">
                    <p className="font-bold">Onboarding Approved & Completed!</p>
                    <p className="text-xs mt-0.5">
                      Your official Employee ID is <strong className="font-mono">{onboarding.employeeIdGenerated}</strong>.
                      Please check your email for your Employee Portal account activation link.
                    </p>
                  </div>
                </div>
              )}

              {onboarding.status === 'Submitted' && (
                <div className="mt-4 p-4 rounded-xl bg-blue-50 border border-blue-200 flex items-center gap-3 text-blue-900 text-sm">
                  <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" />
                  <span>Your onboarding form has been submitted and is currently under HR document verification.</span>
                </div>
              )}
            </div>

            {/* Section 1: Employment Summary (Read-Only from HR Offer) */}
            <div className="card p-6">
              <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100">
                <Briefcase className="w-5 h-5 text-navy-800" />
                <h2 className="text-base font-bold text-navy-900">Employment Information (Confirmed by HR)</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-[11px] font-semibold uppercase text-slate-500">Designation</p>
                  <p className="font-bold text-navy-900 mt-0.5">{onboarding.employmentInfo?.designation || '—'}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-[11px] font-semibold uppercase text-slate-500">Department</p>
                  <p className="font-bold text-navy-900 mt-0.5">{onboarding.employmentInfo?.department || '—'}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-[11px] font-semibold uppercase text-slate-500">Reporting Manager</p>
                  <p className="font-bold text-navy-900 mt-0.5">{onboarding.employmentInfo?.reportingManager || '—'}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-[11px] font-semibold uppercase text-slate-500">Date of Joining</p>
                  <p className="font-bold text-navy-900 mt-0.5">{formatDate(onboarding.employmentInfo?.dateOfJoining)}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-[11px] font-semibold uppercase text-slate-500">Employment Type & Location</p>
                  <p className="font-bold text-navy-900 mt-0.5">
                    {onboarding.employmentInfo?.employmentType} &bull; {onboarding.employmentInfo?.workLocation}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-[11px] font-semibold uppercase text-slate-500">Annual CTC</p>
                  <p className="font-bold text-emerald-700 mt-0.5">
                    {formatINR(onboarding.employmentInfo?.salaryDetails?.annualCtc)}
                  </p>
                </div>
              </div>
            </div>

            {/* Section 2: Personal Information */}
            <div className="card p-6">
              <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100">
                <User className="w-5 h-5 text-navy-800" />
                <h2 className="text-base font-bold text-navy-900">Personal Information</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="label-text">Full Name *</label>
                  <input
                    disabled={isLocked}
                    value={personalInfo.fullName}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, fullName: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Date of Birth *</label>
                  <input
                    type="date"
                    disabled={isLocked}
                    value={personalInfo.dob}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, dob: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Gender *</label>
                  <select
                    disabled={isLocked}
                    value={personalInfo.gender}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, gender: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Mobile Number (1) *</label>
                  <input
                    disabled={isLocked}
                    value={personalInfo.mobile}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, mobile: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Mobile Number (2) / Alternate</label>
                  <input
                    disabled={isLocked}
                    placeholder="Optional alternate phone"
                    value={personalInfo.mobile2}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, mobile2: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Email Address *</label>
                  <input
                    type="email"
                    disabled={isLocked}
                    value={personalInfo.email}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, email: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Blood Group</label>
                  <select
                    disabled={isLocked}
                    value={personalInfo.bloodGroup}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, bloodGroup: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Select Blood Group</option>
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-text">Marital Status</label>
                  <select
                    disabled={isLocked}
                    value={personalInfo.maritalStatus}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, maritalStatus: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Select Status</option>
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Divorced">Divorced</option>
                    <option value="Widowed">Widowed</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">PAN Number</label>
                  <input
                    disabled={isLocked}
                    placeholder="ABCDE1234F"
                    value={personalInfo.panNumber}
                    onChange={(e) =>
                      setPersonalInfo({ ...personalInfo, panNumber: e.target.value.toUpperCase() })
                    }
                    className="input-field uppercase"
                  />
                </div>
                <div>
                  <label className="label-text">Aadhar Number</label>
                  <input
                    disabled={isLocked}
                    placeholder="12-digit Aadhar"
                    value={personalInfo.aadharNumber}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, aadharNumber: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">UAN Number (if applicable)</label>
                  <input
                    disabled={isLocked}
                    placeholder="12-digit UAN"
                    value={personalInfo.uanNumber}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, uanNumber: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Education Qualification (Primary)</label>
                  <input
                    disabled={isLocked}
                    placeholder="e.g., B.E Mechanical / Diploma"
                    value={personalInfo.education1}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, education1: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Additional Qualification (Edu 2)</label>
                  <input
                    disabled={isLocked}
                    placeholder="Optional"
                    value={personalInfo.education2}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, education2: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Last Working Company</label>
                  <input
                    disabled={isLocked}
                    placeholder="Previous employer or Fresher"
                    value={personalInfo.lastWorkingCompany}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, lastWorkingCompany: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Previous Total Experience</label>
                  <input
                    disabled={isLocked}
                    placeholder="e.g., 3.5 Years"
                    value={personalInfo.prevTotalExp}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, prevTotalExp: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="label-text">Permanent Address *</label>
                    <textarea
                      rows={2}
                      disabled={isLocked}
                      value={personalInfo.permanentAddress}
                      onChange={(e) => setPersonalInfo({ ...personalInfo, permanentAddress: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">Current Residential Address *</label>
                    <textarea
                      rows={2}
                      disabled={isLocked}
                      value={personalInfo.currentAddress}
                      onChange={(e) => setPersonalInfo({ ...personalInfo, currentAddress: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2 lg:col-span-3 pt-2 border-t border-slate-100">
                  <p className="text-xs font-bold uppercase tracking-wider text-navy-800 mb-3">
                    Emergency Contact Details
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="label-text">Contact Name</label>
                      <input
                        disabled={isLocked}
                        value={personalInfo.emergencyContactName}
                        onChange={(e) => setPersonalInfo({ ...personalInfo, emergencyContactName: e.target.value })}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="label-text">Relationship</label>
                      <input
                        disabled={isLocked}
                        placeholder="e.g., Father, Spouse, Brother"
                        value={personalInfo.emergencyContactRelationship}
                        onChange={(e) =>
                          setPersonalInfo({ ...personalInfo, emergencyContactRelationship: e.target.value })
                        }
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="label-text">Contact Number</label>
                      <input
                        disabled={isLocked}
                        value={personalInfo.emergencyContactPhone}
                        onChange={(e) => setPersonalInfo({ ...personalInfo, emergencyContactPhone: e.target.value })}
                        className="input-field"
                      />
                    </div>
                  </div>
                </div>
                <div className="sm:col-span-2 lg:col-span-3 pt-2 border-t border-slate-100">
                  <p className="text-xs font-bold uppercase tracking-wider text-navy-800 mb-3">
                    Family Details (Optional / If Applicable)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="label-text">Spouse Name</label>
                      <input
                        disabled={isLocked}
                        value={personalInfo.spouseName}
                        onChange={(e) => setPersonalInfo({ ...personalInfo, spouseName: e.target.value })}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="label-text">Spouse Date of Birth</label>
                      <input
                        type="date"
                        disabled={isLocked}
                        value={personalInfo.spouseDob}
                        onChange={(e) => setPersonalInfo({ ...personalInfo, spouseDob: e.target.value })}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="label-text">Date of Anniversary (DOA)</label>
                      <input
                        type="date"
                        disabled={isLocked}
                        value={personalInfo.dateOfAnniversary}
                        onChange={(e) => setPersonalInfo({ ...personalInfo, dateOfAnniversary: e.target.value })}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="label-text">Kid 1 Name</label>
                      <input
                        disabled={isLocked}
                        value={personalInfo.kid1Name}
                        onChange={(e) => setPersonalInfo({ ...personalInfo, kid1Name: e.target.value })}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="label-text">Kid 1 DOB</label>
                      <input
                        type="date"
                        disabled={isLocked}
                        value={personalInfo.kid1Dob}
                        onChange={(e) => setPersonalInfo({ ...personalInfo, kid1Dob: e.target.value })}
                        className="input-field"
                      />
                    </div>
                    <div className="hidden lg:block" />
                    <div>
                      <label className="label-text">Kid 2 Name</label>
                      <input
                        disabled={isLocked}
                        value={personalInfo.kid2Name}
                        onChange={(e) => setPersonalInfo({ ...personalInfo, kid2Name: e.target.value })}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="label-text">Kid 2 DOB</label>
                      <input
                        type="date"
                        disabled={isLocked}
                        value={personalInfo.kid2Dob}
                        onChange={(e) => setPersonalInfo({ ...personalInfo, kid2Dob: e.target.value })}
                        className="input-field"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: Bank Account & Statutory Details */}
            <div className="card p-6">
              <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100">
                <Landmark className="w-5 h-5 text-navy-800" />
                <h2 className="text-base font-bold text-navy-900">Bank Account & Statutory Information</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="label-text">Account Holder Name *</label>
                  <input
                    disabled={isLocked}
                    value={bankDetails.accountHolderName}
                    onChange={(e) => setBankDetails({ ...bankDetails, accountHolderName: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Bank Name *</label>
                  <input
                    disabled={isLocked}
                    placeholder="e.g., HDFC Bank, SBI"
                    value={bankDetails.bankName}
                    onChange={(e) => setBankDetails({ ...bankDetails, bankName: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Account Number *</label>
                  <input
                    disabled={isLocked}
                    value={bankDetails.accountNumber}
                    onChange={(e) => setBankDetails({ ...bankDetails, accountNumber: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">IFSC Code *</label>
                  <input
                    disabled={isLocked}
                    placeholder="e.g., HDFC0001234"
                    value={bankDetails.ifscCode}
                    onChange={(e) => setBankDetails({ ...bankDetails, ifscCode: e.target.value.toUpperCase() })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Branch Name</label>
                  <input
                    disabled={isLocked}
                    value={bankDetails.branchName}
                    onChange={(e) => setBankDetails({ ...bankDetails, branchName: e.target.value })}
                    className="input-field"
                  />
                </div>

                {customFieldsConfig.map((cf) => (
                  <div key={cf.fieldKey}>
                    <label className="label-text">
                      {cf.label} {cf.required ? '*' : ''}
                    </label>
                    <input
                      disabled={isLocked}
                      value={customFields[cf.fieldKey] || ''}
                      onChange={(e) => setCustomFields({ ...customFields, [cf.fieldKey]: e.target.value })}
                      className="input-field"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Section 4: Required Document Uploads */}
            <div className="card p-6">
              <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100">
                <FileText className="w-5 h-5 text-navy-800" />
                <div>
                  <h2 className="text-base font-bold text-navy-900">Document Uploads</h2>
                  <p className="text-xs text-slate-500">Accepted formats: PDF, JPG, PNG, DOC/DOCX (Max 8 MB per file)</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(onboarding.documents || []).map((doc) => (
                  <div
                    key={doc.docType}
                    className={`p-4 rounded-xl border ${
                      doc.verificationStatus === 'Rejected'
                        ? 'border-rose-300 bg-rose-50/40'
                        : doc.fileUrl
                        ? 'border-emerald-200 bg-emerald-50/20'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-navy-900">
                          {doc.label}{' '}
                          {doc.required && <span className="text-rose-600 text-xs font-bold">* Required</span>}
                        </p>
                        {doc.description && <p className="text-xs text-slate-500 mt-0.5">{doc.description}</p>}
                      </div>
                      <StatusBadge status={doc.verificationStatus} />
                    </div>

                    {doc.rejectionReason && (
                      <p className="mt-2 text-xs text-rose-700 bg-rose-100/70 px-2.5 py-1.5 rounded-lg">
                        <strong>HR Note:</strong> {doc.rejectionReason}
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between gap-2">
                      {doc.fileUrl ? (
                        <a
                          href={resolveFileUrl(doc.fileUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-blue-600 hover:underline truncate max-w-[190px]"
                        >
                          {doc.originalName || 'View Uploaded File'}
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">No file uploaded yet</span>
                      )}

                      {!isLocked && (
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-50 hover:bg-navy-100 text-navy-800 text-xs font-semibold cursor-pointer transition-colors">
                          <Upload className="w-3.5 h-3.5" />
                          {uploadingDoc === doc.docType ? 'Uploading...' : doc.fileUrl ? 'Replace' : 'Upload File'}
                          <input
                            type="file"
                            className="hidden"
                            accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                            disabled={uploadingDoc === doc.docType}
                            onChange={(e) => handleDocUpload(doc.docType, e.target.files?.[0])}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Bar */}
            {!isLocked && (
              <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2 pb-8">
                <button type="button" disabled={saving} onClick={() => handleSave(false)} className="btn-secondary w-full sm:w-auto">
                  <Save className="w-4 h-4" /> Save Draft
                </button>
                <button type="button" disabled={saving} onClick={() => handleSave(true)} className="btn-primary w-full sm:w-auto px-6">
                  <Send className="w-4 h-4" />
                  {saving ? 'Submitting...' : 'Submit Onboarding for HR Verification'}
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
