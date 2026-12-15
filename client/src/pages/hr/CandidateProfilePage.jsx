import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  GraduationCap,
  FileDown,
  Clock,
  Sparkles,
  CalendarClock,
  FileText,
  ClipboardCheck,
  BadgeCheck,
  ExternalLink,
} from 'lucide-react';
import api, { getOfferPdfUrl, resolveFileUrl } from '../../services/api';
import {
  LoadingSpinner,
  Modal,
  SourceBadge,
  StageBadge,
  StatusBadge,
} from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import {
  extractErrorMessage,
  formatDate,
  formatDateTime,
  formatINR,
  PIPELINE_STAGES,
} from '../../utils/formatters';

export default function CandidateProfilePage() {
  const { id } = useParams();
  const toast = useToast();
  const navigate = useNavigate();

  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('timeline');

  const [stageModal, setStageModal] = useState(false);
  const [newStage, setNewStage] = useState('');
  const [stageRemarks, setStageRemarks] = useState('');
  const [updatingStage, setUpdatingStage] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/candidates/${id}`);
      setBundle(res.data.data);
      setNewStage(res.data.data.candidate.currentStage);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleStageUpdate = async (e) => {
    e.preventDefault();
    setUpdatingStage(true);
    try {
      const res = await api.patch(`/candidates/${id}/stage`, { newStage, remarks: stageRemarks });
      toast.success(res.data.message);
      setStageModal(false);
      setStageRemarks('');
      load();
      if (res.data.triggerOfferWorkflow) {
        navigate(`/hr/offers?candidateId=${id}`);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUpdatingStage(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading candidate profile..." />;
  if (!bundle) return null;

  const { candidate, history, interviews, offers, onboarding } = bundle;

  return (
    <div className="space-y-6">
      {/* Breadcrumb + Top Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/hr/candidates"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-navy-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Candidates
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {candidate.currentStage === 'New Application' && (
            <button
              onClick={() => {
                setNewStage('Screening');
                setStageModal(true);
              }}
              className="btn-accent bg-teal-600 hover:bg-teal-700"
            >
              <Sparkles className="w-4 h-4" /> Screen & Generate Candidate ID
            </button>
          )}
          {candidate.candidateId && candidate.currentStage !== 'Onboarding Completed' && (
            <>
              <button onClick={() => setStageModal(true)} className="btn-secondary">
                Change Stage
              </button>
              <Link to={`/hr/interviews?candidateId=${candidate._id}`} className="btn-secondary">
                <CalendarClock className="w-4 h-4" /> Schedule Interview
              </Link>
              <Link to={`/hr/offers?candidateId=${candidate._id}`} className="btn-primary">
                <FileText className="w-4 h-4" /> Offer Letter
              </Link>
            </>
          )}
          {['Joined', 'Joining Pending', 'Offer Accepted'].includes(candidate.currentStage) && (
            <Link to={`/hr/onboarding?candidateId=${candidate._id}`} className="btn-accent">
              <ClipboardCheck className="w-4 h-4" /> Onboarding
            </Link>
          )}
        </div>
      </div>

      {/* Candidate Summary Banner */}
      <div className="card p-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-navy-900">{candidate.name}</h1>
              <StageBadge stage={candidate.currentStage} />
              <SourceBadge source={candidate.source} />
            </div>

            <div className="flex flex-wrap items-center gap-3 mt-2.5 text-xs">
              {candidate.candidateId ? (
                <span className="font-mono font-bold px-2.5 py-1 rounded-md bg-teal-50 text-teal-800 border border-teal-200">
                  Candidate ID: {candidate.candidateId}
                </span>
              ) : (
                <span className="italic text-slate-400">Candidate ID not yet assigned (move to Screening)</span>
              )}

              {candidate.convertedEmployeeId && (
                <span className="inline-flex items-center gap-1 font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <BadgeCheck className="w-3.5 h-3.5" /> Employee ID: {candidate.convertedEmployeeId}
                </span>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-slate-400" /> {candidate.applyingPosition} ({candidate.department})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-slate-400" /> {candidate.email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-slate-400" /> {candidate.mobile}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-slate-400" /> {candidate.location}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-slate-400" /> {candidate.qualification} &bull;{' '}
                {candidate.experience || 0} yrs exp
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0 min-w-[210px] bg-slate-50 rounded-xl p-4 border border-slate-200/80 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Current CTC:</span>
              <strong className="text-navy-900">{formatINR(candidate.currentSalary)}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Expected CTC:</span>
              <strong className="text-navy-900">{formatINR(candidate.expectedSalary)}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Source Detail:</span>
              <strong className="text-navy-900 truncate max-w-[130px]">
                {candidate.agencyName || candidate.referredByName || 'Direct Walk-in'}
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Applied Date:</span>
              <strong className="text-navy-900">{formatDate(candidate.applicationDate)}</strong>
            </div>
            {candidate.fromLocation && (
              <div className="flex justify-between">
                <span className="text-slate-500">Origin / From:</span>
                <strong className="text-navy-900">{candidate.fromLocation}</strong>
              </div>
            )}
            {candidate.noticePeriod && (
              <div className="flex justify-between">
                <span className="text-slate-500">Notice Period:</span>
                <strong className="text-navy-900">{candidate.noticePeriod}</strong>
              </div>
            )}
            {candidate.willingToRelocate && (
              <div className="flex justify-between">
                <span className="text-slate-500">Relocate:</span>
                <strong className="text-navy-900">{candidate.willingToRelocate}</strong>
              </div>
            )}
            {candidate.joiningDate && (
              <div className="flex justify-between">
                <span className="text-slate-500">Joining Date:</span>
                <strong className="text-amber-700">{formatDate(candidate.joiningDate)}</strong>
              </div>
            )}
            {candidate.resume?.url && (
              <a
                href={resolveFileUrl(candidate.resume.url)}
                target="_blank"
                rel="noreferrer"
                className="mt-2 btn-secondary text-xs py-1.5 w-full"
              >
                <FileDown className="w-3.5 h-3.5" /> View Resume
              </a>
            )}
          </div>
        </div>

        {candidate.hrRemarks && (
          <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-600">
            <strong className="text-navy-900">Latest HR Remarks:</strong> {candidate.hrRemarks}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        {[
          { key: 'timeline', label: `Activity Timeline (${history.length})` },
          { key: 'interviews', label: `Interviews (${interviews.length})` },
          { key: 'offers', label: `Offer Letters (${offers.length})` },
          { key: 'onboarding', label: 'Onboarding & Documents' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === t.key
                ? 'border-navy-800 text-navy-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'timeline' && (
        <div className="card p-6">
          <h3 className="text-sm font-bold text-navy-900 mb-5">Complete Candidate Stage History</h3>
          <div className="relative pl-6 border-l-2 border-slate-200 space-y-6">
            {history.map((h) => (
              <div key={h._id} className="relative">
                <span className="w-3.5 h-3.5 rounded-full bg-navy-800 border-2 border-white shadow absolute -left-[31px] top-1" />
                <div className="flex flex-wrap items-center gap-2">
                  {h.previousStage && (
                    <>
                      <StageBadge stage={h.previousStage} />
                      <span className="text-slate-400 text-xs">→</span>
                    </>
                  )}
                  <StageBadge stage={h.newStage} />
                  <span className="text-xs text-slate-400 ml-auto flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {formatDateTime(h.changedAt)}
                  </span>
                </div>
                <p className="text-sm text-slate-700 mt-1.5">{h.remarks}</p>
                <p className="text-xs text-slate-400 mt-1">
                  Updated by <strong>{h.updatedByName}</strong> ({h.updatedByRole?.toUpperCase()})
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'interviews' && (
        <div className="space-y-3">
          {interviews.length === 0 ? (
            <div className="card p-8 text-center text-sm text-slate-500">
              No interviews scheduled yet.{' '}
              <Link to={`/hr/interviews?candidateId=${candidate._id}`} className="text-blue-600 font-semibold underline">
                Schedule Interview
              </Link>
            </div>
          ) : (
            interviews.map((iv) => (
              <div key={iv._id} className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-navy-900">
                      Round {iv.roundNumber}: {iv.round}
                    </h4>
                    <StatusBadge status={iv.result} />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {formatDate(iv.interviewDate)} at {iv.interviewTime} &bull; {iv.mode} &bull; {iv.locationOrLink}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Interviewer: <strong>{iv.interviewerName}</strong> ({iv.interviewerDesignation})
                  </p>
                  {iv.remarks && <p className="text-xs text-slate-700 mt-2 bg-slate-50 p-2 rounded">{iv.remarks}</p>}
                </div>
                <div className="flex gap-4 text-center shrink-0">
                  <div>
                    <p className="text-[10px] uppercase text-slate-400 font-bold">Tech</p>
                    <p className="text-lg font-bold text-navy-900">{iv.technicalRating || '—'}/5</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-slate-400 font-bold">Comm</p>
                    <p className="text-lg font-bold text-navy-900">{iv.communicationRating || '—'}/5</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-slate-400 font-bold">Overall</p>
                    <p className="text-lg font-bold text-teal-700">{iv.overallRating || '—'}/5</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'offers' && (
        <div className="space-y-3">
          {offers.length === 0 ? (
            <div className="card p-8 text-center text-sm text-slate-500">
              No offer letters generated yet.{' '}
              <Link to={`/hr/offers?candidateId=${candidate._id}`} className="text-blue-600 font-semibold underline">
                Generate Offer Letter
              </Link>
            </div>
          ) : (
            offers.map((o) => (
              <div key={o._id} className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-navy-900">{o.offerNumber}</span>
                    <StatusBadge status={o.status} />
                    <span className="text-xs text-slate-500">v{o.version}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-700 mt-1">
                    {o.designation} ({o.department}) &bull; CTC: {formatINR(o.ctc)}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    DOJ: {formatDate(o.dateOfJoining)} &bull; Email Delivery: <strong>{o.emailDeliveryStatus}</strong>
                    {o.emailSentAt ? ` (${formatDateTime(o.emailSentAt)})` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={getOfferPdfUrl(o._id, false)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary text-xs py-2"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Preview PDF
                  </a>
                  <Link to="/hr/offers" className="btn-primary text-xs py-2">
                    Manage Offer
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'onboarding' && (
        <div className="card p-6">
          {!onboarding ? (
            <div className="text-center py-6 text-sm text-slate-500">
              Onboarding has not been initiated yet.{' '}
              <Link to="/hr/onboarding" className="text-blue-600 font-semibold underline">
                Go to Onboarding Portal
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-bold text-navy-900">Onboarding Status: {onboarding.status}</h4>
                  <p className="text-xs text-slate-500">Completion: {onboarding.progressPercentage}%</p>
                </div>
                <Link to="/hr/onboarding" className="btn-primary text-xs">
                  Verify Documents & Approve Conversion
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {onboarding.documents.map((d) => (
                  <div key={d._id} className="p-3 rounded-lg border border-slate-200 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-navy-900 truncate">{d.label}</p>
                      {d.fileUrl && (
                        <a
                          href={resolveFileUrl(d.fileUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-blue-600 hover:underline"
                        >
                          Open Document
                        </a>
                      )}
                    </div>
                    <StatusBadge status={d.verificationStatus} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Stage Update Modal */}
      <Modal
        open={stageModal}
        onClose={() => setStageModal(false)}
        title="Update Candidate Stage"
        subtitle={`Current Stage: ${candidate.currentStage}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleStageUpdate} className="space-y-4">
          <div>
            <label className="label-text">New Stage</label>
            <select value={newStage} onChange={(e) => setNewStage(e.target.value)} className="input-field" required>
              {PIPELINE_STAGES.filter((s) => s !== 'Onboarding Completed').map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">Remarks</label>
            <textarea
              rows={3}
              value={stageRemarks}
              onChange={(e) => setStageRemarks(e.target.value)}
              placeholder="Add HR notes for the candidate timeline..."
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setStageModal(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={updatingStage} className="btn-primary">
              {updatingStage ? 'Saving...' : 'Update Stage'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
