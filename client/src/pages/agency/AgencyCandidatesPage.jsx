import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { UserPlus, Search, Eye, ShieldCheck, ExternalLink } from 'lucide-react';
import api, { getOfferPdfUrl } from '../../services/api';
import {
  EmptyState,
  LoadingSpinner,
  Modal,
  PageHeader,
  Pagination,
  StageBadge,
  StatusBadge,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate, formatDateTime, PIPELINE_STAGES } from '../../utils/formatters';

export default function AgencyCandidatesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [candidates, setCandidates] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [stage, setStage] = useState('all');
  const [page, setPage] = useState(1);

  const [detailBundle, setDetailBundle] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
        ...(search ? { search } : {}),
        ...(stage !== 'all' ? { stage } : {}),
      });
      const res = await api.get(`/candidates?${params.toString()}`);
      setCandidates(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [page, stage]);

  const openDetail = async (id) => {
    setDetailLoading(true);
    try {
      const res = await api.get(`/candidates/${id}`);
      setDetailBundle(res.data.data);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Submitted Candidates"
        subtitle="Real-time status tracking for candidates submitted by your recruitment agency"
        actions={
          <Link to="/agency/submit" className="btn-primary">
            <UserPlus className="w-4 h-4" /> Submit Candidate
          </Link>
        }
      />

      <div className="card p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            load();
          }}
          className="flex flex-wrap gap-3"
        >
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, Candidate ID, position..."
              className="input-field pl-10"
            />
          </div>
          <select value={stage} onChange={(e) => setStage(e.target.value)} className="input-field w-auto">
            <option value="all">All Stages</option>
            {PIPELINE_STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <button type="submit" className="btn-primary">
            Filter
          </button>
        </form>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : candidates.length === 0 ? (
          <EmptyState
            title="No submitted candidates found"
            action={
              <Link to="/agency/submit" className="btn-primary">
                <UserPlus className="w-4 h-4" /> Submit Candidate
              </Link>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Candidate & ID</th>
                    <th className="py-3.5 px-4">Position & Dept</th>
                    <th className="py-3.5 px-4">Recruitment Stage</th>
                    <th className="py-3.5 px-4">Offer Status</th>
                    <th className="py-3.5 px-4">Expected Joining</th>
                    <th className="py-3.5 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {candidates.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-navy-900">{c.name}</p>
                        <p className="text-xs text-slate-500">
                          {c.candidateId ? (
                            <span className="font-mono font-bold text-teal-700">{c.candidateId}</span>
                          ) : (
                            'Pending Screening'
                          )}{' '}
                          &bull; {c.mobile}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-medium text-slate-800">{c.applyingPosition}</p>
                          {c.jobId && (
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-navy-50 text-navy-800 border border-navy-200">
                              {c.jobId}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">{c.department}</p>
                      </td>
                      <td className="py-3.5 px-4 max-w-[260px]">
                        <StageBadge stage={c.currentStage} />
                        {c.sharedFeedback && (
                          <p
                            title={c.sharedFeedback}
                            className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-snug"
                          >
                            {c.sharedFeedback}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {c.offerSummary ? (
                          <div>
                            <StatusBadge status={c.offerSummary.status} />
                            {c.offerSummary.emailSentAt && (
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                Sent {formatDate(c.offerSummary.emailSentAt)}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">Not Issued</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <p className="font-semibold text-slate-800">{formatDate(c.joiningDate)}</p>
                        <StatusBadge status={c.joiningStatus || 'Pending'} />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => openDetail(c._id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-navy-800"
                        >
                          <Eye className="w-3.5 h-3.5" /> Track
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={(p) => setPage(p)} />
          </>
        )}
      </div>

      {/* Candidate Tracking Modal */}
      <Modal
        open={Boolean(detailBundle) || detailLoading}
        onClose={() => setDetailBundle(null)}
        title={detailBundle ? `${detailBundle.candidate.name} (${detailBundle.candidate.candidateId || 'Pending ID'})` : 'Loading...'}
        subtitle={detailBundle ? `${detailBundle.candidate.applyingPosition} • ${detailBundle.candidate.department}` : ''}
        maxWidth="max-w-3xl"
      >
        {detailLoading ? (
          <LoadingSpinner />
        ) : (
          detailBundle && (
            <div className="space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2">
                  <StageBadge stage={detailBundle.candidate.currentStage} />
                  <StatusBadge status={detailBundle.candidate.joiningStatus || 'Pending'} />
                </div>
                <span className="text-slate-600">
                  Expected Joining: <strong>{formatDate(detailBundle.candidate.joiningDate)}</strong>
                </span>
              </div>

              {/* Candidate Details & HR Shared Feedback */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 block">Location</span>
                    <strong className="text-navy-900">{detailBundle.candidate.location || '—'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Qualification</span>
                    <strong className="text-navy-900">{detailBundle.candidate.qualification || '—'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Experience</span>
                    <strong className="text-navy-900">
                      {detailBundle.candidate.experience || 0} yrs
                      {detailBundle.candidate.noticePeriod ? ` • NP: ${detailBundle.candidate.noticePeriod}` : ''}
                    </strong>
                  </div>
                </div>
                {detailBundle.candidate.sharedFeedback && (
                  <div className="pt-2 border-t border-slate-100">
                    <span className="text-slate-400 block mb-0.5">HR Status / Shared Feedback</span>
                    <p className="text-slate-800 font-medium">{detailBundle.candidate.sharedFeedback}</p>
                  </div>
                )}
              </div>

              {/* Offer Status */}
              {detailBundle.offers?.length > 0 && (
                <div className="p-4 rounded-xl border border-slate-200">
                  <h4 className="font-bold text-navy-900 text-sm mb-2">Offer Letter Status</h4>
                  {detailBundle.offers.map((o) => (
                    <div key={o._id} className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-800">
                          {o.offerNumber} — <StatusBadge status={o.status} />
                        </p>
                        <p className="text-slate-500 mt-0.5">
                          Offer Email: <strong>{o.emailDeliveryStatus}</strong>
                          {o.emailSentAt ? ` (${formatDateTime(o.emailSentAt)})` : ''}
                        </p>
                      </div>
                      {user?.agencyRef?.allowSalaryDocumentView ? (
                        <a
                          href={getOfferPdfUrl(o._id, false)}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-secondary text-xs py-1.5"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> View Offer PDF
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                          <ShieldCheck className="w-3.5 h-3.5 text-teal-600" /> Compensation & PDF protected by HR policy
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Shared Interviews */}
              {detailBundle.interviews?.length > 0 && (
                <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                  <h4 className="font-bold text-navy-900 text-sm">Interviews & Shared HR Feedback</h4>
                  {detailBundle.interviews.map((iv) => (
                    <div key={iv._id} className="p-3 rounded-lg bg-slate-50 flex justify-between gap-2">
                      <div>
                        <p className="font-bold text-navy-900">
                          {iv.round} — {formatDate(iv.interviewDate)} at {iv.interviewTime} ({iv.mode})
                        </p>
                        <p className="text-slate-600 mt-0.5">{iv.remarks || 'No remarks shared yet.'}</p>
                      </div>
                      <StatusBadge status={iv.result} />
                    </div>
                  ))}
                </div>
              )}

              {/* Stage Timeline */}
              <div>
                <h4 className="font-bold text-navy-900 text-sm mb-3">Recruitment Activity Timeline</h4>
                <div className="space-y-2.5 border-l-2 border-slate-200 pl-4">
                  {detailBundle.history.map((h) => (
                    <div key={h._id}>
                      <div className="flex items-center justify-between gap-2">
                        <StageBadge stage={h.newStage} />
                        <span className="text-slate-400">{formatDateTime(h.changedAt)}</span>
                      </div>
                      <p className="text-slate-600 mt-1">{h.remarks}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )
        )}
      </Modal>
    </div>
  );
}
