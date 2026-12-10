import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles, Users, Search } from 'lucide-react';
import api from '../../services/api';
import { LoadingSpinner, Modal, PageHeader, SourceBadge } from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import { CANDIDATE_SOURCES, extractErrorMessage, PIPELINE_STAGES } from '../../utils/formatters';

export default function PipelineKanbanPage() {
  const toast = useToast();
  const navigate = useNavigate();

  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sourceFilter, setSourceFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [moveModal, setMoveModal] = useState(null);
  const [targetStage, setTargetStage] = useState('');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/candidates?limit=100');
      setCandidates(res.data.data || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = candidates.filter((c) => {
    if (sourceFilter !== 'all' && c.source !== sourceFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        (c.candidateId || '').toLowerCase().includes(q) ||
        c.applyingPosition.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openMoveModal = (cand) => {
    const idx = PIPELINE_STAGES.indexOf(cand.currentStage);
    const suggestedNext = idx >= 0 && idx < PIPELINE_STAGES.length - 1 ? PIPELINE_STAGES[idx + 1] : cand.currentStage;
    setMoveModal(cand);
    setTargetStage(suggestedNext === 'Rejected' ? 'Offer Letter Generated' : suggestedNext);
    setRemarks('');
  };

  const confirmStageMove = async (e) => {
    e.preventDefault();
    if (!moveModal) return;
    setSaving(true);
    try {
      const res = await api.patch(`/candidates/${moveModal._id}/stage`, {
        newStage: targetStage,
        remarks,
      });
      toast.success(res.data.message);
      const selectedCandId = moveModal._id;
      setMoveModal(null);
      load();
      if (res.data.triggerOfferWorkflow) {
        toast.info('Candidate Selected! Redirecting to Offer Letter generation workflow...');
        setTimeout(() => navigate(`/hr/offers?candidateId=${selectedCandId}`), 900);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Recruitment Pipeline (Kanban Board)"
        subtitle="Track and advance candidates across all 14 standardized Alpha Elevators hiring stages"
        actions={
          <Link to="/hr/candidates" className="btn-secondary">
            <Users className="w-4 h-4" /> Table View
          </Link>
        }
      />

      {/* Filter Bar */}
      <div className="card p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter cards by name, ID, role..."
            className="input-field pl-9 py-1.5"
          />
        </div>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="input-field w-auto py-1.5"
        >
          <option value="all">All Sources</option>
          {CANDIDATE_SOURCES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <p className="text-xs text-slate-500 ml-auto hidden md:block">
          Tip: Moving from <strong>New Application → Screening</strong> automatically generates <code className="font-mono text-teal-700 font-bold">AE-CAN-YYYY-XXXX</code>.
        </p>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading 14-stage Kanban board..." />
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-6 items-start">
          {PIPELINE_STAGES.map((stage) => {
            const colItems = filtered.filter((c) => c.currentStage === stage);
            const isRejected = stage === 'Rejected';
            const isFinal = stage === 'Onboarding Completed';
            return (
              <div
                key={stage}
                className="w-72 shrink-0 rounded-xl bg-slate-100/90 border border-slate-200/90 flex flex-col max-h-[72vh]"
              >
                {/* Column Header */}
                <div
                  className={`px-3.5 py-3 rounded-t-xl border-b border-slate-200 flex items-center justify-between ${
                    isFinal
                      ? 'bg-navy-800 text-white'
                      : isRejected
                      ? 'bg-rose-50 text-rose-900'
                      : 'bg-white text-navy-900'
                  }`}
                >
                  <h3 className="text-xs font-bold truncate pr-2">{stage}</h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      isFinal ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {colItems.length}
                  </span>
                </div>

                {/* Cards */}
                <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                  {colItems.length === 0 ? (
                    <p className="text-[11px] text-slate-400 text-center py-6">No candidates</p>
                  ) : (
                    colItems.map((c) => (
                      <div
                        key={c._id}
                        className="bg-white rounded-lg p-3 border border-slate-200/80 shadow-xs hover:border-blue-300 hover:shadow-sm transition-all"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/hr/candidates/${c._id}`}
                            className="text-xs font-bold text-navy-900 hover:text-blue-700 leading-snug"
                          >
                            {c.name}
                          </Link>
                          {c.candidateId && (
                            <span className="text-[10px] font-mono font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded shrink-0">
                              {c.candidateId}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 mt-1 truncate">{c.applyingPosition}</p>
                        <p className="text-[10px] text-slate-400 truncate">{c.department}</p>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <SourceBadge source={c.source} />
                          {stage !== 'Onboarding Completed' && (
                            <button
                              onClick={() => openMoveModal(c)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded-md transition-colors"
                            >
                              {stage === 'New Application' ? (
                                <>
                                  <Sparkles className="w-3 h-3" /> Screen
                                </>
                              ) : (
                                <>
                                  Move <ArrowRight className="w-3 h-3" />
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Stage Transition Modal */}
      <Modal
        open={Boolean(moveModal)}
        onClose={() => setMoveModal(null)}
        title={`Update Pipeline Stage — ${moveModal?.name}`}
        subtitle={`Current stage: ${moveModal?.currentStage}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={confirmStageMove} className="space-y-4">
          {moveModal?.currentStage === 'New Application' && targetStage === 'Screening' && (
            <div className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-xs text-teal-900 flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <span>
                Moving from <strong>New Application</strong> to <strong>Screening</strong> will automatically generate a
                unique backend Candidate ID (<code className="font-mono font-bold">AE-CAN-YYYY-XXXX</code>).
              </span>
            </div>
          )}

          <div>
            <label className="label-text">New Pipeline Stage</label>
            <select
              value={targetStage}
              onChange={(e) => setTargetStage(e.target.value)}
              className="input-field"
              required
            >
              {PIPELINE_STAGES.filter((s) => s !== 'Onboarding Completed').map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text">HR Remarks (Recorded in Activity Timeline)</label>
            <textarea
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Reason for stage transition, interview notes, or next steps..."
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setMoveModal(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Updating...' : 'Confirm Stage Update'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
