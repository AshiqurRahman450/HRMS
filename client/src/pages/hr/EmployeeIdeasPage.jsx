import { useEffect, useState } from 'react';
import {
  Lightbulb,
  Search,
  MessageSquare,
  Rocket,
  Award,
  Mic,
  Send,
  Copy,
  CheckCircle2,
  ClipboardCheck,
  User,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import api from '../../services/api';
import {
  EmptyState,
  LoadingSpinner,
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../../components/UI';
import {
  IDEA_CATEGORIES,
  IDEA_STATUSES,
  IDEA_TYPES,
  IdeaTypeBadge,
  MANAGEMENT_DECISIONS,
  ProtectedAudioPlayer,
} from '../../components/IdeaVoiceComponents';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDateTime } from '../../utils/formatters';

export default function EmployeeIdeasPage() {
  const toast = useToast();

  const [ideas, setIdeas] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    newSubmissions: 0,
    underReview: 0,
    hrResponded: 0,
    sharedWithManagement: 0,
    approved: 0,
    withVoiceNotes: 0,
  });
  const [defaultMgmtEmail, setDefaultMgmtEmail] = useState('info@alphaelevators.in');
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    category: 'all',
    ideaType: 'all',
    hasVoice: 'all',
  });

  const [expandedThreads, setExpandedThreads] = useState({});

  // HR Respond Modal
  const [respondModal, setRespondModal] = useState(null);
  const [respondForm, setRespondForm] = useState({
    status: 'HR Responded',
    message: '',
    sendEmailNotification: false,
  });

  // Share with Management Modal
  const [mgmtModal, setMgmtModal] = useState(null);
  const [mgmtForm, setMgmtForm] = useState({
    managementRecipientNames: 'Alpha Elevators Management',
    managementRecipientEmails: '',
    managementShareNote: '',
    sendEmailToManagement: true,
  });

  // Update Management Decision Modal
  const [decisionModal, setDecisionModal] = useState(null);
  const [decisionForm, setDecisionForm] = useState({
    managementDecision: 'Shortlisted by Management',
    managementFeedback: '',
    markApproved: false,
  });

  const [saving, setSaving] = useState(false);

  const loadIdeas = async (activeFilters = filters) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (activeFilters.search.trim()) params.set('search', activeFilters.search.trim());
      if (activeFilters.status !== 'all') params.set('status', activeFilters.status);
      if (activeFilters.category !== 'all') params.set('category', activeFilters.category);
      if (activeFilters.ideaType !== 'all') params.set('ideaType', activeFilters.ideaType);
      if (activeFilters.hasVoice !== 'all') params.set('hasVoice', activeFilters.hasVoice);

      const res = await api.get(`/ideas?${params.toString()}`);
      setIdeas(res.data.data || []);
      if (res.data.summary) setSummary(res.data.summary);
      if (res.data.defaultManagementEmail) setDefaultMgmtEmail(res.data.defaultManagementEmail);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIdeas();
  }, [filters.status, filters.category, filters.ideaType, filters.hasVoice]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadIdeas();
  };

  const openRespondModal = (idea) => {
    setRespondModal(idea);
    setRespondForm({
      status: idea.status === 'Submitted' ? 'HR Responded' : idea.status,
      message: '',
      sendEmailNotification: false,
    });
  };

  const handleRespondSubmit = async (e) => {
    e.preventDefault();
    if (!respondModal) return;
    setSaving(true);
    try {
      const res = await api.post(`/ideas/${respondModal._id}/respond`, respondForm);
      toast.success(res.data.message);
      setRespondModal(null);
      loadIdeas();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const openMgmtModal = (idea) => {
    setMgmtModal(idea);
    setMgmtForm({
      managementRecipientNames: idea.managementRecipientNames || 'Alpha Elevators Management',
      managementRecipientEmails: idea.managementRecipientEmails || defaultMgmtEmail,
      managementShareNote: idea.managementShareNote || '',
      sendEmailToManagement: true,
    });
  };

  const buildManagementBriefText = (idea, shareNote = '') => {
    const lines = [
      `ALPHA ELEVATORS — EMPLOYEE INNOVATION BRIEF`,
      `Reference: ${idea.ideaCode} | Type: ${idea.ideaType} | Category: ${idea.category}`,
      `Submitted By: ${idea.employeeName}${idea.employeeId ? ` (${idea.employeeId})` : ''}${
        idea.designation ? ` — ${idea.designation}` : ''
      }${idea.department ? ` / ${idea.department}` : ''}`,
      ``,
      `IDEA: ${idea.title}`,
      idea.noteText ? `\nDetails:\n${idea.noteText}` : '',
      idea.expectedImpact ? `\nExpected Impact:\n${idea.expectedImpact}` : '',
      idea.voiceNote?.url ? `\nVoice Note: Attached in HRMS (${idea.voiceNote.originalName || 'Audio Recording'})` : '',
      shareNote ? `\nHR Recommendation:\n${shareNote}` : '',
    ].filter(Boolean);
    return lines.join('\n');
  };

  const copyManagementBrief = (idea, shareNote = '') => {
    navigator.clipboard.writeText(buildManagementBriefText(idea, shareNote));
    toast.success('Executive Management Brief copied to clipboard! Paste into WhatsApp, Teams, or Email.');
  };

  const handleShareManagement = async (e) => {
    e.preventDefault();
    if (!mgmtModal) return;
    setSaving(true);
    try {
      const res = await api.post(`/ideas/${mgmtModal._id}/share-management`, mgmtForm);
      toast.success(res.data.message);
      setMgmtModal(null);
      loadIdeas();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const openDecisionModal = (idea) => {
    setDecisionModal(idea);
    setDecisionForm({
      managementDecision:
        idea.managementDecision && idea.managementDecision !== 'Not Shared'
          ? idea.managementDecision
          : 'Shortlisted by Management',
      managementFeedback: idea.managementFeedback || '',
      markApproved: idea.status === 'Approved / Implemented',
    });
  };

  const handleDecisionSubmit = async (e) => {
    e.preventDefault();
    if (!decisionModal) return;
    setSaving(true);
    try {
      const res = await api.patch(`/ideas/${decisionModal._id}/management-feedback`, decisionForm);
      toast.success(res.data.message);
      setDecisionModal(null);
      loadIdeas();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employee Ideas & Innovation Hub"
        subtitle="Review employee text notes and voice memos, respond directly, and easily share high-potential ideas with Management"
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard
          label="Total Ideas"
          value={summary.total}
          icon={Lightbulb}
          accent="navy"
          onClick={() => setFilters((f) => ({ ...f, status: 'all', hasVoice: 'all' }))}
        />
        <StatCard
          label="New Submissions"
          value={summary.newSubmissions}
          icon={Sparkles}
          accent="amber"
          onClick={() => setFilters((f) => ({ ...f, status: 'Submitted' }))}
        />
        <StatCard
          label="Voice Ideas"
          value={summary.withVoiceNotes}
          icon={Mic}
          accent="teal"
          onClick={() => setFilters((f) => ({ ...f, status: 'all', hasVoice: 'true' }))}
        />
        <StatCard
          label="HR Responded"
          value={summary.hrResponded}
          icon={MessageSquare}
          accent="blue"
          onClick={() => setFilters((f) => ({ ...f, status: 'HR Responded' }))}
        />
        <StatCard
          label="Shared w/ Mgmt"
          value={summary.sharedWithManagement}
          icon={Rocket}
          accent="violet"
          onClick={() => setFilters((f) => ({ ...f, status: 'Shared with Management' }))}
        />
        <StatCard
          label="Approved / Live"
          value={summary.approved}
          icon={Award}
          accent="emerald"
          onClick={() => setFilters((f) => ({ ...f, status: 'Approved / Implemented' }))}
        />
      </div>

      {/* Filter Bar */}
      <div className="card p-4">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search title, AE-IDEA-..., employee, note..."
              className="input-field pl-9"
            />
          </div>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="input-field"
          >
            <option value="all">All Statuses</option>
            {IDEA_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={filters.ideaType}
            onChange={(e) => setFilters({ ...filters, ideaType: e.target.value })}
            className="input-field"
          >
            <option value="all">All Idea Types</option>
            {IDEA_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            className="input-field"
          >
            <option value="all">All Categories</option>
            {IDEA_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <select
              value={filters.hasVoice}
              onChange={(e) => setFilters({ ...filters, hasVoice: e.target.value })}
              className="input-field flex-1"
            >
              <option value="all">All Formats</option>
              <option value="true">With Voice Note</option>
              <option value="false">Text Note Only</option>
            </select>
            <button type="submit" className="btn-primary px-3.5 shrink-0">
              Go
            </button>
          </div>
        </form>
      </div>

      {/* Ideas Feed */}
      {loading ? (
        <LoadingSpinner label="Loading employee ideas..." />
      ) : ideas.length === 0 ? (
        <div className="card p-6">
          <EmptyState
            icon={Lightbulb}
            title="No employee ideas found"
            description="When employees share innovative or crazy ideas via text notes or voice notes from the Employee Portal, they will appear right here."
          />
        </div>
      ) : (
        <div className="space-y-4">
          {ideas.map((idea) => {
            const threadOpen = Boolean(expandedThreads[idea._id]);
            const responses = idea.responses || [];
            return (
              <div key={idea._id} className="card p-5 space-y-4">
                {/* Header: Employee & Status */}
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded">
                        {idea.ideaCode}
                      </span>
                      <IdeaTypeBadge type={idea.ideaType} />
                      <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
                        {idea.category}
                      </span>
                      {idea.voiceNote?.url && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                          <Mic className="w-3 h-3" /> Voice Note
                        </span>
                      )}
                      <StatusBadge status={idea.status} />
                    </div>

                    <h3 className="text-lg font-bold text-navy-900">{idea.title}</h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        {idea.employeeName}
                        {idea.employeeId && (
                          <span className="font-mono text-navy-800 ml-1">({idea.employeeId})</span>
                        )}
                      </span>
                      {(idea.designation || idea.department) && (
                        <span>
                          {idea.designation || 'Employee'}
                          {idea.department ? ` • ${idea.department}` : ''}
                        </span>
                      )}
                      <span>Submitted {formatDateTime(idea.createdAt)}</span>
                    </div>
                  </div>

                  {/* Quick HR Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openRespondModal(idea)}
                      className="btn-secondary text-xs"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-blue-600" /> Respond to Employee
                    </button>
                    <button
                      type="button"
                      onClick={() => openMgmtModal(idea)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold shadow-xs transition-colors"
                    >
                      <Rocket className="w-3.5 h-3.5" />
                      {idea.sharedWithManagement ? 'Re-Share w/ Management' : 'Share with Management'}
                    </button>
                    {idea.sharedWithManagement && (
                      <button
                        type="button"
                        onClick={() => openDecisionModal(idea)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold transition-colors"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" /> Mgmt Decision
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => copyManagementBrief(idea, idea.managementShareNote)}
                      title="Copy executive summary for WhatsApp / Teams / Email"
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy Brief
                    </button>
                  </div>
                </div>

                {/* Idea Written Note & Expected Impact */}
                {idea.noteText && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                    {idea.noteText}
                  </div>
                )}

                {idea.expectedImpact && (
                  <div className="px-4 py-2.5 rounded-lg bg-emerald-50/70 border border-emerald-100 text-xs text-emerald-950">
                    <strong className="text-emerald-800">Employee Expected Impact:</strong> {idea.expectedImpact}
                  </div>
                )}

                {/* Playable Employee Voice Note */}
                {idea.voiceNote?.url && <ProtectedAudioPlayer ideaId={idea._id} voiceNote={idea.voiceNote} />}

                {/* Status Callouts: HR Response & Management Share */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {idea.hrResponse && (
                    <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-blue-900 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                          HR Response ({idea.hrRespondedByName || 'HR'})
                        </span>
                        <span className="text-[10px] text-blue-700">{formatDateTime(idea.hrRespondedAt)}</span>
                      </div>
                      <p className="text-navy-900 whitespace-pre-line">{idea.hrResponse}</p>
                    </div>
                  )}

                  {idea.sharedWithManagement && (
                    <div className="p-3.5 rounded-xl bg-violet-50/70 border border-violet-200 text-xs space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-violet-900 flex items-center gap-1.5">
                          <Rocket className="w-3.5 h-3.5 text-violet-600" />
                          Shared with {idea.managementRecipientNames || 'Management'}
                        </span>
                        <StatusBadge status={idea.managementDecision || 'Pending Management Review'} />
                      </div>
                      {idea.managementRecipientEmails && (
                        <p className="text-[11px] text-violet-700">
                          Sent to: <strong>{idea.managementRecipientEmails}</strong>
                          {idea.managementEmailStatus ? ` (${idea.managementEmailStatus})` : ''}
                        </p>
                      )}
                      {idea.managementShareNote && (
                        <p className="text-violet-950">
                          <strong>HR Note:</strong> {idea.managementShareNote}
                        </p>
                      )}
                      {idea.managementFeedback && (
                        <p className="text-indigo-950 bg-white/80 border border-violet-200 rounded-lg p-2">
                          <strong>Management Feedback:</strong> {idea.managementFeedback}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Full Discussion Thread */}
                {responses.length > 0 && (
                  <div className="pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedThreads((prev) => ({ ...prev, [idea._id]: !prev[idea._id] }))
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-800 hover:text-blue-600"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      {threadOpen ? 'Hide' : 'Show'} Conversation History ({responses.length})
                      {threadOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {threadOpen && (
                      <div className="mt-3 space-y-2">
                        {responses.map((r) => (
                          <div
                            key={r._id}
                            className={`p-3 rounded-xl text-xs border ${
                              r.isManagementUpdate
                                ? 'bg-violet-50/70 border-violet-200 text-violet-950'
                                : r.respondedByRole === 'hr'
                                ? 'bg-blue-50/60 border-blue-200 text-navy-900'
                                : 'bg-slate-50 border-slate-200 text-slate-800'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="font-bold">
                                {r.respondedByName}{' '}
                                <span className="font-normal text-slate-500">
                                  ({r.isManagementUpdate ? 'Management Escalation' : r.respondedByRole === 'hr' ? 'HR' : 'Employee'})
                                </span>
                              </span>
                              <span className="text-[10px] text-slate-400">{formatDateTime(r.createdAt)}</span>
                            </div>
                            <p className="whitespace-pre-line">{r.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* HR Response Modal */}
      <Modal
        open={Boolean(respondModal)}
        onClose={() => setRespondModal(null)}
        title={`Respond to Employee Idea — ${respondModal?.ideaCode || ''}`}
        subtitle={
          respondModal
            ? `${respondModal.employeeName} • "${respondModal.title}"`
            : ''
        }
        maxWidth="max-w-xl"
      >
        {respondModal && (
          <form onSubmit={handleRespondSubmit} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p className="font-bold text-navy-900">{respondModal.title}</p>
              {respondModal.noteText && (
                <p className="text-slate-600 line-clamp-4 whitespace-pre-line">{respondModal.noteText}</p>
              )}
              {respondModal.voiceNote?.url && (
                <p className="text-teal-700 font-semibold">Voice note attached ({respondModal.voiceNote.originalName})</p>
              )}
            </div>

            <div>
              <label className="label-text">Update Idea Status</label>
              <select
                value={respondForm.status}
                onChange={(e) => setRespondForm({ ...respondForm, status: e.target.value })}
                className="input-field"
              >
                <option value="Under HR Review">Under HR Review</option>
                <option value="HR Responded">HR Responded</option>
                <option value="Shared with Management">Shared with Management</option>
                <option value="Approved / Implemented">Approved / Implemented</option>
                <option value="Not Selected">Not Selected</option>
              </select>
            </div>

            <div>
              <label className="label-text">HR Response Message to Employee *</label>
              <textarea
                required
                rows={4}
                placeholder="Thank the employee, share feedback, ask clarifying questions, or explain next steps..."
                value={respondForm.message}
                onChange={(e) => setRespondForm({ ...respondForm, message: e.target.value })}
                className="input-field"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={respondForm.sendEmailNotification}
                onChange={(e) =>
                  setRespondForm({ ...respondForm, sendEmailNotification: e.target.checked })
                }
                className="rounded border-slate-300"
              />
              Also send an email copy of this response to {respondModal.employeeEmail}
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRespondModal(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                <Send className="w-4 h-4" /> {saving ? 'Sending...' : 'Send Response & Notify Employee'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Share with Management Modal */}
      <Modal
        open={Boolean(mgmtModal)}
        onClose={() => setMgmtModal(null)}
        title={`Share Idea with Management — ${mgmtModal?.ideaCode || ''}`}
        subtitle="Escalate this employee idea to leadership with one click — voice notes are attached automatically"
        maxWidth="max-w-xl"
      >
        {mgmtModal && (
          <form onSubmit={handleShareManagement} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-violet-50 border border-violet-200 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-violet-950">{mgmtModal.title}</span>
                <IdeaTypeBadge type={mgmtModal.ideaType} />
              </div>
              <p className="text-violet-800">
                Proposed by <strong>{mgmtModal.employeeName}</strong>
                {mgmtModal.employeeId ? ` (${mgmtModal.employeeId})` : ''}
                {mgmtModal.department ? ` • ${mgmtModal.department}` : ''}
              </p>
              {mgmtModal.voiceNote?.url && (
                <p className="text-teal-800 font-semibold flex items-center gap-1 pt-1">
                  <Mic className="w-3.5 h-3.5" /> Employee voice note will be automatically attached to the Management email!
                </p>
              )}
            </div>

            <div>
              <label className="label-text">Management Recipient Name / Group *</label>
              <input
                required
                placeholder="e.g., Managing Director & Operations Leadership"
                value={mgmtForm.managementRecipientNames}
                onChange={(e) =>
                  setMgmtForm({ ...mgmtForm, managementRecipientNames: e.target.value })
                }
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">
                Management Email(s) {mgmtForm.sendEmailToManagement ? '*' : '(Optional)'}
              </label>
              <input
                required={mgmtForm.sendEmailToManagement}
                placeholder="md@alphaelevators.in, director@alphaelevators.in"
                value={mgmtForm.managementRecipientEmails}
                onChange={(e) =>
                  setMgmtForm({ ...mgmtForm, managementRecipientEmails: e.target.value })
                }
                className="input-field"
              />
              <p className="text-[11px] text-slate-500 mt-1">Separate multiple Management emails with commas.</p>
            </div>

            <div>
              <label className="label-text">HR Recommendation / Executive Brief for Management</label>
              <textarea
                rows={4}
                placeholder="Summarize why HR recommends this idea for Management review, potential ROI, feasibility, or pilot plan..."
                value={mgmtForm.managementShareNote}
                onChange={(e) => setMgmtForm({ ...mgmtForm, managementShareNote: e.target.value })}
                className="input-field"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={mgmtForm.sendEmailToManagement}
                onChange={(e) =>
                  setMgmtForm({ ...mgmtForm, sendEmailToManagement: e.target.checked })
                }
                className="rounded border-slate-300"
              />
              Email formatted Innovation Brief (+ voice note attachment) to Management immediately
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => copyManagementBrief(mgmtModal, mgmtForm.managementShareNote)}
                className="btn-secondary text-xs"
              >
                <Copy className="w-3.5 h-3.5" /> Copy Brief (WhatsApp / Teams)
              </button>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setMgmtModal(null)} className="btn-secondary">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold shadow-xs"
                >
                  <Rocket className="w-4 h-4" /> {saving ? 'Sharing...' : 'Share with Management'}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      {/* Update Management Decision Modal */}
      <Modal
        open={Boolean(decisionModal)}
        onClose={() => setDecisionModal(null)}
        title={`Log Management Decision — ${decisionModal?.ideaCode || ''}`}
        subtitle="Record Management's feedback and automatically update the employee"
        maxWidth="max-w-lg"
      >
        {decisionModal && (
          <form onSubmit={handleDecisionSubmit} className="space-y-4">
            <div>
              <label className="label-text">Management Decision *</label>
              <select
                value={decisionForm.managementDecision}
                onChange={(e) =>
                  setDecisionForm({ ...decisionForm, managementDecision: e.target.value })
                }
                className="input-field"
              >
                {MANAGEMENT_DECISIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text">Management Remarks / Action Plan</label>
              <textarea
                rows={4}
                placeholder="Share Management's appreciation, pilot timeline, recognition reward, or next steps..."
                value={decisionForm.managementFeedback}
                onChange={(e) =>
                  setDecisionForm({ ...decisionForm, managementFeedback: e.target.value })
                }
                className="input-field"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={
                  decisionForm.markApproved ||
                  decisionForm.managementDecision === 'Approved for Implementation'
                }
                onChange={(e) =>
                  setDecisionForm({ ...decisionForm, markApproved: e.target.checked })
                }
                className="rounded border-slate-300"
              />
              Mark overall idea status as <strong>Approved / Implemented</strong>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setDecisionModal(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                <ClipboardCheck className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Management Decision'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
