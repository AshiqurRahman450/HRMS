import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ClipboardPlus,
  Copy,
  ExternalLink,
  CheckCircle2,
  XCircle,
  BadgeCheck,
  FileText,
  Sparkles,
} from 'lucide-react';
import api, { resolveFileUrl } from '../../services/api';
import {
  EmptyState,
  LoadingSpinner,
  Modal,
  PageHeader,
  StatusBadge,
} from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate } from '../../utils/formatters';

export default function OnboardingPage() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const preselectCandId = searchParams.get('candidateId') || '';
  const handledPreselectRef = useRef('');

  const [onboardings, setOnboardings] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);

  const [initModal, setInitModal] = useState(Boolean(preselectCandId));
  const [initForm, setInitForm] = useState({
    candidateRef: preselectCandId,
    reportingManager: 'Rajeshwar K (VP Operations)',
    workLocation: 'Chennai',
  });

  const [reviewModal, setReviewModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectingDocId, setRejectingDocId] = useState('');
  const [converting, setConverting] = useState(false);
  const [conversionSuccess, setConversionSuccess] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [obRes, cRes] = await Promise.all([api.get('/onboarding'), api.get('/candidates?limit=500')]);
      const obList = obRes.data.data || [];
      setOnboardings(obList);
      let eligible = (cRes.data.data || []).filter((c) =>
        ['Joined', 'Joining Pending', 'Offer Accepted'].includes(c.currentStage)
      );
      if (preselectCandId) {
        let match = eligible.find((c) => String(c._id) === String(preselectCandId));
        if (!match) {
          try {
            const singleRes = await api.get(`/candidates/${preselectCandId}`);
            const singleCand = singleRes.data?.data?.candidate;
            if (singleCand) {
              eligible = [singleCand, ...eligible];
              match = singleCand;
            }
          } catch {
            // ignore
          }
        }
        if (match && handledPreselectRef.current !== preselectCandId) {
          handledPreselectRef.current = preselectCandId;
          setInitForm((prev) => ({
            ...prev,
            candidateRef: match._id,
            workLocation:
              match.location && match.location !== 'Not Specified' ? match.location : prev.workLocation,
          }));
          setInitModal(true);
        }
      }
      setCandidates(eligible);
      if (reviewModal) {
        const fresh = obList.find((o) => o._id === reviewModal._id);
        if (fresh) setReviewModal(fresh);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [preselectCandId]);

  const handleInitiate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/onboarding/initiate', initForm);
      toast.success(res.data.message);
      setInitModal(false);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const getOnboardingLink = (ob) => `${window.location.origin}/onboarding/${ob.secureToken}`;

  const copyLink = (ob) => {
    navigator.clipboard.writeText(getOnboardingLink(ob));
    toast.success('Secure candidate onboarding link copied to clipboard.');
  };

  const handleVerifyDoc = async (obId, docId, verificationStatus, reason = '') => {
    try {
      const res = await api.patch(`/onboarding/${obId}/documents/${docId}/verify`, {
        verificationStatus,
        rejectionReason: reason,
      });
      toast.success(res.data.message);
      setRejectingDocId('');
      setRejectReason('');
      setReviewModal(res.data.data);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleApproveAndConvert = async (ob) => {
    if (
      !window.confirm(
        `Approve onboarding for ${ob.personalInfo?.fullName || ob.candidateId}?\n\nThis will:\n1. Generate official Employee ID (AE-EMP-YYYY-XXXX)\n2. Retain ${ob.candidateId} as historical reference\n3. Create Employee Profile & Employee Portal login\n4. Email the Employee Account Activation link`
      )
    ) {
      return;
    }
    setConverting(true);
    try {
      const res = await api.post(`/onboarding/${ob._id}/approve-convert`, {});
      toast.success(res.data.message);
      setConversionSuccess({
        oldCandidateId: res.data.data.oldCandidateId,
        newEmployeeId: res.data.data.newEmployeeId,
        name: res.data.data.employee.fullName,
        email: res.data.data.employee.email,
        activationUrl: res.data.activationUrl,
      });
      setReviewModal(null);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setConverting(false);
    }
  };

  const allRequiredDocsVerified = (ob) =>
    (ob?.documents || []).filter((d) => d.required).every((d) => d.verificationStatus === 'Verified');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employee Onboarding & ID Conversion"
        subtitle="Send secure time-limited onboarding links, verify uploaded documents, and convert Candidate ID → Employee ID"
        actions={
          <button onClick={() => setInitModal(true)} className="btn-primary">
            <ClipboardPlus className="w-4 h-4" /> Initiate Onboarding
          </button>
        }
      />

      {conversionSuccess && (
        <div className="card p-5 border-emerald-300 bg-emerald-50/70">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <BadgeCheck className="w-7 h-7 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-bold text-emerald-950">
                  Candidate Successfully Converted to Official Employee!
                </h3>
                <p className="text-sm text-emerald-900 mt-1">
                  <strong>{conversionSuccess.name}</strong> ({conversionSuccess.email}):{' '}
                  <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-emerald-200">
                    {conversionSuccess.oldCandidateId}
                  </span>{' '}
                  →{' '}
                  <span className="font-mono font-bold bg-navy-800 text-white px-2 py-0.5 rounded">
                    {conversionSuccess.newEmployeeId}
                  </span>
                </p>
                <p className="text-xs text-emerald-800 mt-1.5">
                  Activation Link emailed to employee:{' '}
                  <a
                    href={conversionSuccess.activationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline font-semibold"
                  >
                    {conversionSuccess.activationUrl}
                  </a>
                </p>
              </div>
            </div>
            <button onClick={() => setConversionSuccess(null)} className="btn-secondary text-xs shrink-0">
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : onboardings.length === 0 ? (
          <EmptyState
            title="No onboarding records initiated yet"
            description="Once a candidate joins, click Initiate Onboarding to send them a secure digital onboarding link."
            action={
              <button onClick={() => setInitModal(true)} className="btn-primary">
                <ClipboardPlus className="w-4 h-4" /> Initiate Onboarding
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Candidate & IDs</th>
                  <th className="py-3.5 px-4">Role & DOJ</th>
                  <th className="py-3.5 px-4">Form Progress</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {onboardings.map((ob) => {
                  const reqDocs = (ob.documents || []).filter((d) => d.required);
                  const verifiedCount = reqDocs.filter((d) => d.verificationStatus === 'Verified').length;
                  return (
                    <tr key={ob._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-navy-900">
                          {ob.personalInfo?.fullName || ob.candidateRef?.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1 text-xs">
                          <span className="font-mono font-semibold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded">
                            {ob.candidateId}
                          </span>
                          {ob.employeeIdGenerated && (
                            <span className="font-mono font-bold text-white bg-navy-800 px-1.5 py-0.5 rounded">
                              → {ob.employeeIdGenerated}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-800">{ob.employmentInfo?.designation}</p>
                        <p className="text-xs text-slate-500">
                          {ob.employmentInfo?.department} &bull; DOJ {formatDate(ob.employmentInfo?.dateOfJoining)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 min-w-[170px]">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-semibold text-slate-700">{ob.progressPercentage}%</span>
                          <span className="text-slate-500">
                            {verifiedCount}/{reqDocs.length} req docs verified
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-navy-800 to-tealbrand-500"
                            style={{ width: `${ob.progressPercentage}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={ob.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            onClick={() => copyLink(ob)}
                            title="Copy secure candidate link"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                          >
                            <Copy className="w-3.5 h-3.5" /> Copy Link
                          </button>
                          <a
                            href={getOnboardingLink(ob)}
                            target="_blank"
                            rel="noreferrer"
                            title="Open Candidate Onboarding Form"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                          >
                            <ExternalLink className="w-3.5 h-3.5" /> Form
                          </a>
                          <button
                            onClick={() => setReviewModal(ob)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-800 hover:bg-navy-700 text-white text-xs font-semibold"
                          >
                            <FileText className="w-3.5 h-3.5" /> Verify & Convert
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Initiate Onboarding Modal */}
      <Modal
        open={initModal}
        onClose={() => setInitModal(false)}
        title="Initiate Digital Employee Onboarding"
        subtitle="Generates a secure time-limited onboarding form link and emails it to the candidate"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleInitiate} className="space-y-4">
          <div>
            <label className="label-text">Select Joined / Joining Pending Candidate *</label>
            <select
              required
              value={initForm.candidateRef}
              onChange={(e) => setInitForm({ ...initForm, candidateRef: e.target.value })}
              className="input-field"
            >
              <option value="">Choose candidate...</option>
              {candidates.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.candidateId} — {c.name} ({c.applyingPosition}) [{c.currentStage}]
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">Reporting Manager</label>
            <input
              value={initForm.reportingManager}
              onChange={(e) => setInitForm({ ...initForm, reportingManager: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Work Location</label>
            <input
              value={initForm.workLocation}
              onChange={(e) => setInitForm({ ...initForm, workLocation: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setInitModal(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Generating Link...' : 'Confirm Joining & Send Onboarding Link'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Document Verification & Candidate->Employee Conversion Modal */}
      <Modal
        open={Boolean(reviewModal)}
        onClose={() => setReviewModal(null)}
        title={`Document Verification & Conversion — ${reviewModal?.personalInfo?.fullName || reviewModal?.candidateId}`}
        subtitle={`Candidate ID: ${reviewModal?.candidateId} • Status: ${reviewModal?.status}`}
        maxWidth="max-w-4xl"
      >
        {reviewModal && (
          <div className="space-y-5">
            {/* Personal & Bank Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <p className="font-bold text-navy-900 text-sm mb-2">Personal & Statutory Details</p>
                <p><strong>Name:</strong> {reviewModal.personalInfo?.fullName || '—'}</p>
                <p><strong>DOB / Gender / Blood:</strong> {formatDate(reviewModal.personalInfo?.dob)} / {reviewModal.personalInfo?.gender || '—'} / {reviewModal.personalInfo?.bloodGroup || '—'}</p>
                <p><strong>Marital Status:</strong> {reviewModal.personalInfo?.maritalStatus || '—'}</p>
                <p><strong>Mobile / Email:</strong> {reviewModal.personalInfo?.mobile}{reviewModal.personalInfo?.mobile2 ? ` / ${reviewModal.personalInfo.mobile2}` : ''} / {reviewModal.personalInfo?.email}</p>
                <p><strong>PAN / Aadhar / UAN:</strong> {reviewModal.personalInfo?.panNumber || '—'} / {reviewModal.personalInfo?.aadharNumber || '—'} / {reviewModal.personalInfo?.uanNumber || '—'}</p>
                <p><strong>Emergency Contact:</strong> {reviewModal.personalInfo?.emergencyContactName || '—'} ({reviewModal.personalInfo?.emergencyContactRelationship || '—'}) {reviewModal.personalInfo?.emergencyContactPhone || ''}</p>
                <p><strong>Permanent Address:</strong> {reviewModal.personalInfo?.permanentAddress || '—'}</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <p className="font-bold text-navy-900 text-sm mb-2">Bank & Employment</p>
                <p><strong>Role:</strong> {reviewModal.employmentInfo?.designation} ({reviewModal.employmentInfo?.department})</p>
                <p><strong>Bank:</strong> {reviewModal.bankDetails?.bankName || '—'} ({reviewModal.bankDetails?.ifscCode || '—'})</p>
                <p><strong>Account No:</strong> {reviewModal.bankDetails?.accountNumber || '—'}</p>
                <p><strong>Reporting Manager:</strong> {reviewModal.employmentInfo?.reportingManager || '—'}</p>
              </div>
            </div>

            {/* Uploaded Documents Verification Grid */}
            <div>
              <h4 className="text-sm font-bold text-navy-900 mb-3">Uploaded Documents Verification</h4>
              <div className="space-y-2.5">
                {(reviewModal.documents || []).map((doc) => (
                  <div
                    key={doc._id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-navy-900">{doc.label}</p>
                        {doc.required && (
                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-50 text-rose-700">
                            Required
                          </span>
                        )}
                        <StatusBadge status={doc.verificationStatus} />
                      </div>
                      {doc.fileUrl ? (
                        <a
                          href={resolveFileUrl(doc.fileUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1 mt-1"
                        >
                          <ExternalLink className="w-3 h-3" /> {doc.originalName || 'Inspect Uploaded Document'}
                        </a>
                      ) : (
                        <p className="text-xs text-slate-400 mt-0.5">Not yet uploaded by candidate</p>
                      )}
                      {doc.rejectionReason && (
                        <p className="text-xs text-rose-600 mt-1">Rejection Note: {doc.rejectionReason}</p>
                      )}
                    </div>

                    {doc.fileUrl && reviewModal.status !== 'Completed' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleVerifyDoc(reviewModal._id, doc._id, 'Verified')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                        </button>
                        <button
                          onClick={() => setRejectingDocId(doc._id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {rejectingDocId && (
                <div className="mt-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row gap-2">
                  <input
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Reason for rejecting document (shown to candidate)..."
                    className="input-field flex-1"
                  />
                  <button
                    onClick={() => handleVerifyDoc(reviewModal._id, rejectingDocId, 'Rejected', rejectReason)}
                    className="btn-danger text-xs"
                  >
                    Confirm Reject
                  </button>
                  <button onClick={() => setRejectingDocId('')} className="btn-secondary text-xs">
                    Cancel
                  </button>
                </div>
              )}
            </div>

            {/* Candidate ID -> Employee ID Conversion CTA */}
            {reviewModal.status !== 'Completed' ? (
              <div className="p-4 rounded-xl bg-navy-50 border border-navy-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-xs text-navy-900">
                  <p className="font-bold text-sm flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-teal-600" /> Automatic Candidate ID → Employee ID Conversion
                  </p>
                  <p className="text-slate-600 mt-1">
                    Requires: (1) Candidate Joined, (2) Onboarding Form Submitted, (3) All Required Documents Verified.
                  </p>
                </div>
                <button
                  disabled={
                    converting ||
                    !['Submitted', 'Under Verification', 'Approved'].includes(reviewModal.status) ||
                    !allRequiredDocsVerified(reviewModal)
                  }
                  onClick={() => handleApproveAndConvert(reviewModal)}
                  className="btn-primary shrink-0"
                >
                  <BadgeCheck className="w-4 h-4" />
                  {converting ? 'Converting...' : 'Approve & Generate Employee ID'}
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 font-semibold flex items-center gap-2">
                <BadgeCheck className="w-5 h-5 text-emerald-600" />
                Converted: {reviewModal.candidateId} → {reviewModal.employeeIdGenerated} (Approved on{' '}
                {formatDate(reviewModal.hrApprovedAt)})
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
