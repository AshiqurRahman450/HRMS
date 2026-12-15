import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  UserPlus,
  Search,
  Eye,
  Sparkles,
  AlertTriangle,
  Kanban,
  Filter,
  FileDown,
} from 'lucide-react';
import api, { resolveFileUrl } from '../../services/api';
import {
  EmptyState,
  LoadingSpinner,
  Modal,
  PageHeader,
  Pagination,
  SourceBadge,
  StageBadge,
} from '../../components/UI';
import CandidateFormModal from '../../components/CandidateFormModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  CANDIDATE_SOURCES,
  extractErrorMessage,
  formatDate,
  PIPELINE_STAGES,
} from '../../utils/formatters';

export default function CandidatesPage() {
  const { branding } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [candidates, setCandidates] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [stage, setStage] = useState(searchParams.get('stage') || 'all');
  const [source, setSource] = useState(searchParams.get('source') || 'all');
  const [agencyId, setAgencyId] = useState(searchParams.get('agencyId') || 'all');
  const [agencies, setAgencies] = useState([]);
  const [department, setDepartment] = useState('all');
  const [duplicatesOnly, setDuplicatesOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [addModalOpen, setAddModalOpen] = useState(searchParams.get('add') === 'true');
  const [dupModal, setDupModal] = useState(null);
  const [dupNotes, setDupNotes] = useState('');
  const [busyId, setBusyId] = useState('');

  const loadCandidates = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
        ...(search ? { search } : {}),
        ...(stage !== 'all' ? { stage } : {}),
        ...(source !== 'all' ? { source } : {}),
        ...(agencyId !== 'all' ? { agencyId } : {}),
        ...(department !== 'all' ? { department } : {}),
        ...(duplicatesOnly ? { duplicatesOnly: 'true' } : {}),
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
    api
      .get('/agencies')
      .then((res) => setAgencies(res.data.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadCandidates();
  }, [page, stage, source, agencyId, department, duplicatesOnly]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    loadCandidates();
  };

  const handleMoveToScreening = async (cand) => {
    setBusyId(cand._id);
    try {
      const res = await api.patch(`/candidates/${cand._id}/stage`, {
        newStage: 'Screening',
        remarks: 'Initiated HR screening from candidate directory.',
      });
      toast.success(res.data.message);
      loadCandidates();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusyId('');
    }
  };

  const handleResolveDuplicate = async (resolution) => {
    if (!dupModal) return;
    try {
      await api.patch(`/candidates/${dupModal._id}/resolve-duplicate`, {
        resolution,
        notes: dupNotes,
      });
      toast.success(`Duplicate resolved as "${resolution}".`);
      setDupModal(null);
      setDupNotes('');
      loadCandidates();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Candidate Directory & Sourcing"
        subtitle="Manage Direct Walk-in, Recruitment Agency, and Employee Referral applications"
        actions={
          <>
            <Link to="/hr/pipeline" className="btn-secondary">
              <Kanban className="w-4 h-4" /> Kanban View
            </Link>
            <button onClick={() => setAddModalOpen(true)} className="btn-primary">
              <UserPlus className="w-4 h-4" /> Add Candidate
            </button>
          </>
        }
      />

      {/* Source Quick Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { label: 'All Candidates', src: 'all', dup: false },
          { label: 'Recruitment Agencies', src: 'Agency', dup: false },
          { label: 'Employee Referrals', src: 'Employee Referral', dup: false },
          { label: 'Direct Walk-in', src: 'Direct Walk-in', dup: false },
          { label: 'Duplicate Review', src: 'all', dup: true },
        ].map((tab) => {
          const active = source === tab.src && duplicatesOnly === tab.dup;
          return (
            <button
              key={tab.label}
              onClick={() => {
                setSource(tab.src);
                if (tab.src !== 'Agency') setAgencyId('all');
                setDuplicatesOnly(tab.dup);
                setPage(1);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-all ${
                active
                  ? 'bg-navy-800 text-white border-navy-800 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.dup && <AlertTriangle className="w-3.5 h-3.5 inline mr-1.5 text-amber-500" />}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Filters & Search */}
      <div className="card p-4">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, Candidate ID, mobile, email, position..."
              className="input-field pl-10"
            />
          </div>
          <div className="md:col-span-2">
            <select
              value={agencyId}
              onChange={(e) => {
                setAgencyId(e.target.value);
                if (e.target.value !== 'all') setSource('Agency');
                setPage(1);
              }}
              className="input-field"
            >
              <option value="all">All Agencies</option>
              {agencies.map((ag) => (
                <option key={ag._id} value={ag._id}>
                  {ag.name} ({ag.metrics?.submitted || 0})
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={stage}
              onChange={(e) => {
                setStage(e.target.value);
                setPage(1);
              }}
              className="input-field"
            >
              <option value="all">All Stages</option>
              <option value="Interview Scheduled,Technical Interview,HR Interview,Management Interview">
                All Interview Stages
              </option>
              {PIPELINE_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                setPage(1);
              }}
              className="input-field"
            >
              <option value="all">All Departments</option>
              {(branding?.departments || []).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2 flex gap-2">
            <button type="submit" className="btn-primary flex-1 py-2">
              <Filter className="w-4 h-4" /> Filter
            </button>
          </div>
        </form>
      </div>

      {/* Data Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : candidates.length === 0 ? (
          <EmptyState
            title="No candidates found"
            description="Adjust your search/filters or add a new candidate to start tracking."
            action={
              <button onClick={() => setAddModalOpen(true)} className="btn-primary">
                <UserPlus className="w-4 h-4" /> Add Candidate
              </button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Candidate & ID</th>
                    <th className="py-3.5 px-4">Position & Dept</th>
                    <th className="py-3.5 px-4">Source</th>
                    <th className="py-3.5 px-4">Pipeline Stage</th>
                    <th className="py-3.5 px-4">Applied</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {candidates.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/hr/candidates/${c._id}`}
                            className="font-bold text-navy-900 hover:text-blue-700"
                          >
                            {c.name}
                          </Link>
                          {c.isDuplicateFlagged && (
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-amber-100 text-amber-800">
                              Duplicate
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                          {c.candidateId ? (
                            <span className="font-mono font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded">
                              {c.candidateId}
                            </span>
                          ) : (
                            <span className="text-[11px] italic text-slate-400">ID generated at Screening</span>
                          )}
                          <span>&bull; {c.mobile}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-semibold text-slate-800">{c.applyingPosition}</p>
                          {c.jobId && (
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-navy-50 text-navy-800 border border-navy-200">
                              {c.jobId}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">{c.department} &bull; {c.experience || 0} yrs</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <SourceBadge source={c.source} />
                        <p className="text-xs text-slate-500 mt-1">
                          {c.agencyName || c.referredByName || 'Direct'}
                        </p>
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
                        {c.convertedEmployeeId && (
                          <p className="text-[11px] font-mono font-bold text-emerald-700 mt-1">
                            EMP: {c.convertedEmployeeId}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {formatDate(c.applicationDate)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {c.currentStage === 'New Application' && (
                            <button
                              disabled={busyId === c._id}
                              onClick={() => handleMoveToScreening(c)}
                              title="Move to Screening & auto-generate Candidate ID"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              {busyId === c._id ? 'Generating...' : 'Screen & Gen ID'}
                            </button>
                          )}
                          {c.isDuplicateFlagged && (
                            <button
                              onClick={() => setDupModal(c)}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold"
                            >
                              Resolve
                            </button>
                          )}
                          {c.resume?.url && (
                            <a
                              href={resolveFileUrl(c.resume.url)}
                              target="_blank"
                              rel="noreferrer"
                              title="Download Resume"
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                            >
                              <FileDown className="w-4 h-4" />
                            </a>
                          )}
                          <Link
                            to={`/hr/candidates/${c._id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-navy-800"
                          >
                            <Eye className="w-3.5 h-3.5" /> Profile
                          </Link>
                        </div>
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

      {/* Add Candidate Modal */}
      <CandidateFormModal
        open={addModalOpen}
        onClose={() => {
          setAddModalOpen(false);
          if (searchParams.get('add')) {
            searchParams.delete('add');
            setSearchParams(searchParams);
          }
        }}
        onSuccess={() => loadCandidates()}
      />

      {/* Duplicate Resolution Modal */}
      <Modal
        open={Boolean(dupModal)}
        onClose={() => setDupModal(null)}
        title="Resolve Duplicate Candidate Record"
        subtitle="Compare with the existing candidate record and choose an authorized HR resolution"
        maxWidth="max-w-lg"
      >
        {dupModal && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1">
              <p className="font-bold text-amber-900">Flagged Record: {dupModal.name}</p>
              <p className="text-amber-800">
                {dupModal.email} &bull; {dupModal.mobile} &bull; Source: {dupModal.source}
              </p>
              {dupModal.duplicateOfCandidateRef && (
                <p className="text-amber-900 pt-2 border-t border-amber-200/80 mt-2">
                  Matches Existing: <strong>{dupModal.duplicateOfCandidateRef.name}</strong> (
                  {dupModal.duplicateOfCandidateRef.candidateId || 'No ID yet'} &bull;{' '}
                  {dupModal.duplicateOfCandidateRef.currentStage})
                </p>
              )}
            </div>
            <div>
              <label className="label-text">Resolution Remarks</label>
              <textarea
                rows={3}
                value={dupNotes}
                onChange={(e) => setDupNotes(e.target.value)}
                placeholder="Document HR decision for audit trail..."
                className="input-field"
              />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button onClick={() => handleResolveDuplicate('Merged')} className="btn-danger text-xs">
                Merge / Reject Duplicate
              </button>
              <button onClick={() => handleResolveDuplicate('Dismissed')} className="btn-secondary text-xs">
                Dismiss Flag
              </button>
              <button onClick={() => handleResolveDuplicate('Approved Separate')} className="btn-primary text-xs">
                Approve as Separate Record
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
