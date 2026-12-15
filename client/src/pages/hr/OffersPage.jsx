import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FilePlus2,
  Eye,
  Download,
  Send,
  CheckCircle2,
  RefreshCw,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import api, { getOfferPdfUrl } from '../../services/api';
import {
  EmptyState,
  LoadingSpinner,
  Modal,
  PageHeader,
  StatusBadge,
} from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import {
  extractErrorMessage,
  formatDate,
  formatDateTime,
  formatINR,
  toInputDate,
} from '../../utils/formatters';

export default function OffersPage() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const preselectCandId = searchParams.get('candidateId') || '';
  const initialStatus = searchParams.get('status') || 'all';
  const handledPreselectRef = useRef('');

  const [offers, setOffers] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');

  const [createOpen, setCreateOpen] = useState(Boolean(preselectCandId));
  const [editingOffer, setEditingOffer] = useState(null);
  const [form, setForm] = useState({
    candidateRef: preselectCandId,
    candidateSalutation: 'Mr.',
    designation: '',
    department: '',
    jobLocation: 'Chennai',
    dateOfJoining: toInputDate(new Date(Date.now() + 14 * 86400000)),
    acceptanceDeadline: toInputDate(new Date(Date.now() + 3 * 86400000)),
    employmentType: 'Permanent',
    probationPeriod: '6 Months',
    ctc: 450000,
    signatoryName: 'JAISON MANICKAM, R',
    signatoryDesignation: 'HUMAN RESOURCES',
  });
  const [saving, setSaving] = useState(false);

  const [previewOffer, setPreviewOffer] = useState(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [acceptModal, setAcceptModal] = useState(null);
  const [acceptForm, setAcceptForm] = useState({ accepted: true, confirmedJoiningDate: '', remarks: '' });

  const openPdfPreview = async (offer) => {
    setPreviewOffer(offer);
    setPreviewLoading(true);
    setPreviewError('');
    if (previewBlobUrl) {
      URL.revokeObjectURL(previewBlobUrl);
      setPreviewBlobUrl('');
    }
    try {
      const res = await api.get(`/offers/${offer._id}/pdf?refresh=true`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setPreviewBlobUrl(url);
    } catch (err) {
      setPreviewError(extractErrorMessage(err, 'Failed to load PDF preview.'));
    } finally {
      setPreviewLoading(false);
    }
  };

  const closePdfPreview = () => {
    if (previewBlobUrl) {
      URL.revokeObjectURL(previewBlobUrl);
      setPreviewBlobUrl('');
    }
    setPreviewOffer(null);
    setPreviewError('');
  };

  useEffect(() => {
    return () => {
      if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl);
    };
  }, [previewBlobUrl]);

  const load = async () => {
    setLoading(true);
    try {
      const offerQuery = statusFilter !== 'all' ? `&status=${encodeURIComponent(statusFilter)}` : '';
      const [oRes, cRes] = await Promise.all([
        api.get(`/offers?limit=50${offerQuery}`),
        api.get('/candidates?limit=500'),
      ]);
      setOffers(oRes.data.data || []);
      let eligible = (cRes.data.data || []).filter((c) => Boolean(c.candidateId));

      if (preselectCandId) {
        let match = eligible.find((c) => String(c._id) === String(preselectCandId));
        if (!match) {
          try {
            const singleRes = await api.get(`/candidates/${preselectCandId}`);
            const singleCand = singleRes.data?.data?.candidate;
            if (singleCand && singleCand.candidateId) {
              eligible = [singleCand, ...eligible];
              match = singleCand;
            }
          } catch {
            // ignore if invalid ID
          }
        }
        if (match && handledPreselectRef.current !== preselectCandId) {
          handledPreselectRef.current = preselectCandId;
          setForm((prev) => ({
            ...prev,
            candidateRef: match._id,
            designation: match.applyingPosition || prev.designation,
            department: match.department || prev.department,
            jobLocation:
              match.location && match.location !== 'Not Specified' ? match.location : prev.jobLocation,
            ctc: match.expectedSalary > 0 ? match.expectedSalary : prev.ctc,
          }));
          setCreateOpen(true);
        }
      }

      setCandidates(eligible);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [preselectCandId, statusFilter]);

  const handleCandidateSelect = (cid) => {
    const match = candidates.find((c) => c._id === cid);
    setForm((prev) => ({
      ...prev,
      candidateRef: cid,
      designation: match?.applyingPosition || prev.designation,
      department: match?.department || prev.department,
      ctc: match?.expectedSalary || prev.ctc,
    }));
  };

  const openEdit = (offer) => {
    setEditingOffer(offer);
    setForm({
      candidateRef: offer.candidateRef?._id || offer.candidateRef,
      candidateSalutation: offer.candidateSalutation || 'Mr./Ms.',
      designation: offer.designation,
      department: offer.department,
      jobLocation: offer.jobLocation,
      dateOfJoining: toInputDate(offer.dateOfJoining),
      acceptanceDeadline: toInputDate(offer.acceptanceDeadline),
      employmentType: offer.employmentType,
      probationPeriod: offer.probationPeriod,
      ctc: offer.ctc,
      signatoryName: offer.signatoryName,
      signatoryDesignation: offer.signatoryDesignation,
    });
    setCreateOpen(true);
  };

  const handleSaveOffer = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingOffer) {
        const res = await api.put(`/offers/${editingOffer._id}`, form);
        toast.success(res.data.message);
      } else {
        const res = await api.post('/offers', form);
        toast.success(res.data.message);
      }
      setCreateOpen(false);
      setEditingOffer(null);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleApproveAndSend = async (offer) => {
    if (
      !window.confirm(
        `Approve Offer Letter ${offer.offerNumber} and email the PDF to ${offer.candidateEmail}?\n\nThis will also notify the recruitment agency (if agency-sourced) and schedule the 2-day joining reminder.`
      )
    ) {
      return;
    }
    setBusyId(offer._id);
    try {
      const res = await api.post(`/offers/${offer._id}/approve-send`);
      toast.success(res.data.message);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusyId('');
    }
  };

  const handleRecordAcceptance = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post(`/offers/${acceptModal._id}/acceptance`, acceptForm);
      toast.success(res.data.message);
      setAcceptModal(null);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Live monthly breakdown preview inside create form
  const monthlyGross = Math.round(Number(form.ctc || 0) / 12);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Offer Letter Generation & Approval"
        subtitle="Generate official Alpha Elevators 2-page PDF offer letters, approve before dispatch, and track acceptance"
        actions={
          <button
            onClick={() => {
              setEditingOffer(null);
              setCreateOpen(true);
            }}
            className="btn-primary"
          >
            <FilePlus2 className="w-4 h-4" /> Generate Offer Letter
          </button>
        }
      />

      {/* Offer Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {['all', 'Draft', 'Pending Approval', 'Approved', 'Sent', 'Accepted', 'Declined'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              statusFilter === st
                ? 'bg-navy-800 text-white border-navy-800'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {st === 'all' ? 'All Offers' : st}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : offers.length === 0 ? (
          <EmptyState
            title="No offer letters generated yet"
            description="Select a candidate to generate an official Alpha Elevators offer letter PDF."
            action={
              <button onClick={() => setCreateOpen(true)} className="btn-primary">
                <FilePlus2 className="w-4 h-4" /> Create First Offer Letter
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Offer Ref & Candidate</th>
                  <th className="py-3.5 px-4">Role & Location</th>
                  <th className="py-3.5 px-4">CTC & DOJ</th>
                  <th className="py-3.5 px-4">Status & Email Delivery</th>
                  <th className="py-3.5 px-4 text-right">HR Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {offers.map((o) => (
                  <tr key={o._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-mono font-bold text-navy-900">
                        {o.offerNumber} <span className="text-[10px] font-sans text-slate-400">v{o.version}</span>
                      </p>
                      <p className="font-semibold text-slate-800 mt-0.5">{o.candidateName}</p>
                      <p className="text-xs text-slate-500">
                        <span className="font-mono text-teal-700">{o.candidateId}</span> &bull; {o.candidateEmail}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800">{o.designation}</p>
                      <p className="text-xs text-slate-500">
                        {o.department} &bull; {o.jobLocation}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {o.employmentType} &bull; Probation: {o.probationPeriod}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-navy-900">{formatINR(o.ctc)} / yr</p>
                      <p className="text-xs text-slate-600 mt-0.5">DOJ: {formatDate(o.dateOfJoining)}</p>
                      <p className="text-[11px] text-slate-400">Accept by: {formatDate(o.acceptanceDeadline)}</p>
                    </td>
                    <td className="py-3.5 px-4 space-y-1">
                      <div>
                        <StatusBadge status={o.status} />
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Email: <strong>{o.emailDeliveryStatus}</strong>
                        {o.emailSentAt ? ` (${formatDateTime(o.emailSentAt)})` : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <button
                          onClick={() => openPdfPreview(o)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                        >
                          <Eye className="w-3.5 h-3.5" /> Preview PDF
                        </button>
                        <a
                          href={`${getOfferPdfUrl(o._id, true)}&refresh=true`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                        >
                          <Download className="w-3.5 h-3.5" /> PDF
                        </a>
                        <button
                          onClick={() => openEdit(o)}
                          title="Edit details & regenerate PDF"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Edit
                        </button>
                        {['Draft', 'Pending Approval', 'Approved'].includes(o.status) && (
                          <button
                            disabled={busyId === o._id}
                            onClick={() => handleApproveAndSend(o)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-800 hover:bg-navy-700 text-white text-xs font-semibold"
                          >
                            <Send className="w-3.5 h-3.5" />
                            {busyId === o._id ? 'Sending...' : 'Approve & Send'}
                          </button>
                        )}
                        {o.status === 'Sent' && (
                          <button
                            onClick={() => {
                              setAcceptModal(o);
                              setAcceptForm({
                                accepted: true,
                                confirmedJoiningDate: toInputDate(o.dateOfJoining),
                                remarks: '',
                              });
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Record Acceptance
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Offer Modal */}
      <Modal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setEditingOffer(null);
        }}
        title={editingOffer ? `Edit & Regenerate Offer (${editingOffer.offerNumber})` : 'Generate Alpha Elevators Offer Letter'}
        subtitle="Generates the official 2-page PDF with Alpha Elevators logo, CTC table, and joining credentials checklist"
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSaveOffer} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {!editingOffer && (
              <div className="sm:col-span-2">
                <label className="label-text">Select Candidate *</label>
                <select
                  required
                  value={form.candidateRef}
                  onChange={(e) => handleCandidateSelect(e.target.value)}
                  className="input-field"
                >
                  <option value="">Choose candidate (must have Candidate ID)...</option>
                  {candidates.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.candidateId} — {c.name} ({c.applyingPosition}) [{c.currentStage}]
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="label-text">Salutation</label>
              <select
                value={form.candidateSalutation}
                onChange={(e) => setForm({ ...form, candidateSalutation: e.target.value })}
                className="input-field"
              >
                <option value="Mr.">Mr.</option>
                <option value="Ms.">Ms.</option>
                <option value="Mrs.">Mrs.</option>
                <option value="Mr./Ms.">Mr./Ms.</option>
              </select>
            </div>

            <div>
              <label className="label-text">Designation *</label>
              <input
                required
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Department *</label>
              <input
                required
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Job Location *</label>
              <input
                required
                value={form.jobLocation}
                onChange={(e) => setForm({ ...form, jobLocation: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Date of Joining *</label>
              <input
                type="date"
                required
                value={form.dateOfJoining}
                onChange={(e) => setForm({ ...form, dateOfJoining: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Offer Acceptance Deadline *</label>
              <input
                type="date"
                required
                value={form.acceptanceDeadline}
                onChange={(e) => setForm({ ...form, acceptanceDeadline: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Employment Type</label>
              <select
                value={form.employmentType}
                onChange={(e) => setForm({ ...form, employmentType: e.target.value })}
                className="input-field"
              >
                <option value="Permanent">Permanent</option>
                <option value="Contract">Contract</option>
                <option value="Probationary">Probationary</option>
                <option value="Intern">Intern</option>
              </select>
            </div>

            <div>
              <label className="label-text">Probation Period</label>
              <input
                value={form.probationPeriod}
                onChange={(e) => setForm({ ...form, probationPeriod: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Annual CTC (INR) *</label>
              <input
                type="number"
                required
                min={50000}
                value={form.ctc}
                onChange={(e) => setForm({ ...form, ctc: Number(e.target.value) })}
                className="input-field"
              />
            </div>

            <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-3 text-xs flex flex-col justify-center">
              <p className="font-bold text-navy-900">Auto-Calculated Salary Structure</p>
              <p className="text-slate-600 mt-0.5">
                Gross Monthly: <strong>{formatINR(monthlyGross)}</strong> &bull; Basic (45%):{' '}
                <strong>{formatINR(Math.round(monthlyGross * 0.45))}</strong> &bull; HRA (20%):{' '}
                <strong>{formatINR(Math.round(monthlyGross * 0.2))}</strong>
              </p>
            </div>

            <div>
              <label className="label-text">Authorized Signatory Name</label>
              <input
                value={form.signatoryName}
                onChange={(e) => setForm({ ...form, signatoryName: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Signatory Designation</label>
              <input
                value={form.signatoryDesignation}
                onChange={(e) => setForm({ ...form, signatoryDesignation: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Generating PDF...' : editingOffer ? 'Save & Regenerate PDF' : 'Generate Offer PDF (Draft)'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Inline PDF Preview Modal */}
      <Modal
        open={Boolean(previewOffer)}
        onClose={closePdfPreview}
        title={`Offer Letter Preview — ${previewOffer?.candidateId}`}
        subtitle={`${previewOffer?.candidateName} (${previewOffer?.candidateId}) — 2-Page Official Alpha Elevators Offer PDF`}
        maxWidth="max-w-4xl"
      >
        {previewOffer && (
          <div className="space-y-3">
            {previewLoading ? (
              <div className="h-[65vh] flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50">
                <LoadingSpinner label="Rendering Alpha Elevators Offer Letter PDF..." />
              </div>
            ) : previewError ? (
              <div className="h-[40vh] flex flex-col items-center justify-center rounded-lg border border-rose-200 bg-rose-50/60 p-6 text-center">
                <p className="text-sm font-semibold text-rose-800">{previewError}</p>
                <button onClick={() => openPdfPreview(previewOffer)} className="btn-secondary mt-3 text-xs">
                  Retry Preview
                </button>
              </div>
            ) : (
              <object
                data={previewBlobUrl}
                type="application/pdf"
                className="w-full h-[65vh] rounded-lg border border-slate-200 bg-slate-100"
              >
                <iframe
                  title="Offer Letter PDF Preview"
                  src={previewBlobUrl}
                  className="w-full h-[65vh] rounded-lg border border-slate-200"
                />
              </object>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              {previewBlobUrl && (
                <a
                  href={previewBlobUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary"
                >
                  <ExternalLink className="w-4 h-4" /> Open in New Tab
                </a>
              )}
              <a href={`${getOfferPdfUrl(previewOffer._id, true)}&refresh=true`} className="btn-secondary">
                <Download className="w-4 h-4" /> Download PDF
              </a>
              {['Draft', 'Pending Approval', 'Approved'].includes(previewOffer.status) && (
                <button
                  onClick={() => {
                    const target = previewOffer;
                    closePdfPreview();
                    handleApproveAndSend(target);
                  }}
                  className="btn-primary"
                >
                  <Send className="w-4 h-4" /> Approve & Email Offer Letter
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Record Acceptance Modal */}
      <Modal
        open={Boolean(acceptModal)}
        onClose={() => setAcceptModal(null)}
        title={`Record Candidate Offer Response — ${acceptModal?.candidateName}`}
        subtitle={`Offer Ref: ${acceptModal?.offerNumber}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleRecordAcceptance} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAcceptForm({ ...acceptForm, accepted: true })}
              className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 ${
                acceptForm.accepted
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" /> Offer Accepted
            </button>
            <button
              type="button"
              onClick={() => setAcceptForm({ ...acceptForm, accepted: false })}
              className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 ${
                !acceptForm.accepted
                  ? 'bg-rose-50 border-rose-500 text-rose-800'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              <XCircle className="w-4 h-4" /> Offer Declined
            </button>
          </div>

          {acceptForm.accepted && (
            <div>
              <label className="label-text">Confirmed Date of Joining *</label>
              <input
                type="date"
                required
                value={acceptForm.confirmedJoiningDate}
                onChange={(e) => setAcceptForm({ ...acceptForm, confirmedJoiningDate: e.target.value })}
                className="input-field"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                A 2-day pre-joining HR verification reminder will automatically be scheduled for this date.
              </p>
            </div>
          )}

          <div>
            <label className="label-text">Remarks</label>
            <textarea
              rows={2}
              value={acceptForm.remarks}
              onChange={(e) => setAcceptForm({ ...acceptForm, remarks: e.target.value })}
              placeholder="Signed duplicate received via email..."
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAcceptModal(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Recording...' : 'Save Candidate Response'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
