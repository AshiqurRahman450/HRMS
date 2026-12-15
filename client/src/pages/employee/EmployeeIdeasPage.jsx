import { useEffect, useState } from 'react';
import {
  Lightbulb,
  Send,
  MessageSquare,
  Rocket,
  CheckCircle2,
  Sparkles,
  Award,
  Mic,
  FileText,
  ChevronDown,
  ChevronUp,
  CornerDownRight,
} from 'lucide-react';
import api from '../../services/api';
import {
  EmptyState,
  LoadingSpinner,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../../components/UI';
import {
  IDEA_CATEGORIES,
  IDEA_TYPES,
  IdeaTypeBadge,
  ProtectedAudioPlayer,
  VoiceNoteRecorder,
} from '../../components/IdeaVoiceComponents';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDateTime } from '../../utils/formatters';

export default function EmployeeIdeasPage() {
  const toast = useToast();

  const [ideas, setIdeas] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    submitted: 0,
    responded: 0,
    sharedWithManagement: 0,
    approved: 0,
    withVoiceNotes: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    ideaType: 'Innovative Idea',
    category: 'Product & Engineering',
    noteText: '',
    expectedImpact: '',
  });
  const [voiceFile, setVoiceFile] = useState(null);
  const [voiceDuration, setVoiceDuration] = useState(0);

  const [expandedThreads, setExpandedThreads] = useState({});
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replyingId, setReplyingId] = useState('');

  const loadIdeas = async () => {
    setLoading(true);
    try {
      const res = await api.get('/ideas/mine');
      setIdeas(res.data.data || []);
      if (res.data.summary) setSummary(res.data.summary);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIdeas();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      return toast.error('Please enter a short title for your idea.');
    }
    if (!form.noteText.trim() && !voiceFile) {
      return toast.error('Please write a note, record/upload a voice note, or attach both.');
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('ideaType', form.ideaType);
      fd.append('category', form.category);
      fd.append('noteText', form.noteText.trim());
      fd.append('expectedImpact', form.expectedImpact.trim());
      fd.append('durationSeconds', String(voiceDuration || 0));
      if (voiceFile) {
        fd.append('voiceNote', voiceFile);
      }

      const res = await api.post('/ideas', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(res.data.message);
      setForm({
        title: '',
        ideaType: 'Innovative Idea',
        category: 'Product & Engineering',
        noteText: '',
        expectedImpact: '',
      });
      setVoiceFile(null);
      setVoiceDuration(0);
      loadIdeas();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleFollowUp = async (ideaId) => {
    const msg = (replyDrafts[ideaId] || '').trim();
    if (!msg) return toast.error('Please enter your follow-up note first.');

    setReplyingId(ideaId);
    try {
      const res = await api.post(`/ideas/${ideaId}/followup`, { message: msg });
      toast.success(res.data.message);
      setReplyDrafts((prev) => ({ ...prev, [ideaId]: '' }));
      setIdeas((prev) => prev.map((it) => (it._id === ideaId ? res.data.data : it)));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setReplyingId('');
    }
  };

  const filteredIdeas = ideas.filter((idea) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'pending') return ['Submitted', 'Under HR Review'].includes(idea.status);
    if (statusFilter === 'management') return Boolean(idea.sharedWithManagement);
    return idea.status === statusFilter;
  });

  return (
    <div className="space-y-6 max-w-6xl">
      <PageHeader
        title="COVE – Culling Out Innovative Ideas!"
        subtitle="Share your innovative or crazy ideas via text notes or voice notes — HR responds directly and shares standout ideas straight with Management"
      />

      {/* Inviting 3-Step Hero Banner */}
      <div className="card p-6 bg-gradient-to-r from-navy-900 via-navy-800 to-slate-900 text-white border-0 overflow-hidden relative">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tealbrand-500/20 border border-tealbrand-400/30 text-tealbrand-300 text-xs font-bold mb-3">
              <Sparkles className="w-3.5 h-3.5" /> COVE – Culling Out Innovative Ideas!
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Got an Innovative or Crazy Idea? Let HR &amp; Management Hear It!
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
              No idea is too small or too wild — whether it improves elevator safety, speeds up site service,
              delights customers, saves cost, or sparks something totally new. Write a quick note or hit record to
              send a voice memo!
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2.5 shrink-0 text-center">
            <div className="px-3 py-2.5 rounded-xl bg-white/10 border border-white/10">
              <Mic className="w-4 h-4 text-tealbrand-400 mx-auto mb-1" />
              <p className="text-[11px] font-bold">1. Note / Voice</p>
              <p className="text-[10px] text-slate-300">Share anytime</p>
            </div>
            <div className="px-3 py-2.5 rounded-xl bg-white/10 border border-white/10">
              <MessageSquare className="w-4 h-4 text-blue-300 mx-auto mb-1" />
              <p className="text-[11px] font-bold">2. HR Reply</p>
              <p className="text-[10px] text-slate-300">Direct feedback</p>
            </div>
            <div className="px-3 py-2.5 rounded-xl bg-white/10 border border-white/10">
              <Rocket className="w-4 h-4 text-amber-300 mx-auto mb-1" />
              <p className="text-[11px] font-bold">3. Management</p>
              <p className="text-[10px] text-slate-300">Easy escalation</p>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="My Shared Ideas" value={summary.total} icon={Lightbulb} accent="navy" />
        <StatCard label="HR Responded" value={summary.responded} icon={MessageSquare} accent="blue" />
        <StatCard label="Shared w/ Management" value={summary.sharedWithManagement} icon={Rocket} accent="violet" />
        <StatCard label="Approved / Live" value={summary.approved} icon={Award} accent="emerald" />
      </div>

      {/* Share New Idea Form */}
      <div className="card p-6">
        <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-slate-100">
          <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
            <Lightbulb className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-navy-900">Pitch a New Idea to HR</h3>
            <p className="text-xs text-slate-500">
              Share a written note, a recorded voice note, or both — HR gets notified immediately.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Idea Vibe Selector */}
          <div>
            <label className="label-text mb-2">What kind of idea is this?</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {IDEA_TYPES.map((typeOpt) => {
                const Icon = typeOpt.icon;
                const active = form.ideaType === typeOpt.value;
                return (
                  <button
                    key={typeOpt.value}
                    type="button"
                    onClick={() => setForm({ ...form, ideaType: typeOpt.value })}
                    className={`text-left p-3 rounded-xl border transition-all ${
                      active
                        ? 'border-blue-500 bg-blue-50/70 ring-2 ring-blue-500/20'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className={`w-4 h-4 ${active ? 'text-blue-600' : 'text-slate-500'}`} />
                      <span className="text-xs font-bold text-navy-900">{typeOpt.label}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">{typeOpt.hint}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="label-text">Idea Title *</label>
              <input
                required
                maxLength={180}
                placeholder="e.g., QR code on every lift panel for instant service logs & client feedback"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-field"
              >
                {IDEA_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <label className="label-text flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                Written Idea Note (Optional if attaching a voice note)
              </label>
              <textarea
                rows={4}
                placeholder="Explain your innovative or crazy idea freely — what problem it solves, how it could work, or even a rough sketch of your thought..."
                value={form.noteText}
                onChange={(e) => setForm({ ...form, noteText: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Expected Impact / Benefit (Optional)</label>
              <textarea
                rows={4}
                placeholder="e.g., Saves 30% technician downtime, increases AMC renewals, boosts team morale..."
                value={form.expectedImpact}
                onChange={(e) => setForm({ ...form, expectedImpact: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          {/* Live Voice Recorder + Audio Upload */}
          <VoiceNoteRecorder
            file={voiceFile}
            duration={voiceDuration}
            onChange={(file, dur) => {
              setVoiceFile(file);
              setVoiceDuration(dur);
            }}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <p className="text-xs text-slate-500">
              Your name and Employee ID are attached so HR &amp; Management can credit and follow up with you directly.
            </p>
            <button type="submit" disabled={submitting} className="btn-primary px-6 shrink-0">
              <Send className="w-4 h-4" />
              {submitting ? 'Sharing with HR...' : 'Share Idea with HR'}
            </button>
          </div>
        </form>
      </div>

      {/* My Shared Ideas Tracker */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-navy-900">My Shared Ideas &amp; HR / Management Updates</h3>
            <p className="text-xs text-slate-500">Track HR responses, management escalations, and reply anytime</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: `All (${ideas.length})` },
              { id: 'pending', label: 'Awaiting HR' },
              { id: 'HR Responded', label: 'HR Responded' },
              { id: 'management', label: 'Shared w/ Management' },
              { id: 'Approved / Implemented', label: 'Approved' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  statusFilter === tab.id
                    ? 'bg-navy-800 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading your ideas..." />
        ) : filteredIdeas.length === 0 ? (
          <div className="card p-6">
            <EmptyState
              icon={Lightbulb}
              title={ideas.length === 0 ? 'No ideas shared yet — drop your first one above!' : 'No ideas match this filter'}
              description={
                ideas.length === 0
                  ? 'Write a quick note or record a voice memo above. HR reviews every submission and shares top ideas directly with Management.'
                  : 'Try switching the status filter above to see all your submitted ideas.'
              }
            />
          </div>
        ) : (
          <div className="space-y-4">
            {filteredIdeas.map((idea) => {
              const threadOpen = Boolean(expandedThreads[idea._id]);
              const responses = idea.responses || [];
              return (
                <div key={idea._id} className="card p-5 space-y-4">
                  {/* Top Row */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded">
                          {idea.ideaCode}
                        </span>
                        <IdeaTypeBadge type={idea.ideaType} />
                        <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
                          {idea.category}
                        </span>
                      </div>
                      <h4 className="text-base font-bold text-navy-900">{idea.title}</h4>
                      <p className="text-[11px] text-slate-400">Submitted on {formatDateTime(idea.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={idea.status} />
                    </div>
                  </div>

                  {/* Written Note & Impact */}
                  {idea.noteText && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                      {idea.noteText}
                    </div>
                  )}
                  {idea.expectedImpact && (
                    <div className="text-xs text-slate-600 bg-emerald-50/60 border border-emerald-100 rounded-lg px-3.5 py-2.5">
                      <strong className="text-emerald-800">Expected Impact:</strong> {idea.expectedImpact}
                    </div>
                  )}

                  {/* Voice Note Player */}
                  {idea.voiceNote?.url && <ProtectedAudioPlayer ideaId={idea._id} voiceNote={idea.voiceNote} />}

                  {/* Shared with Management Spotlight */}
                  {idea.sharedWithManagement && (
                    <div className="p-4 rounded-xl bg-gradient-to-r from-violet-50 to-indigo-50 border border-violet-200 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold text-violet-900 flex items-center gap-1.5">
                          <Rocket className="w-4 h-4 text-violet-600" />
                          Shared with Alpha Elevators Management ({idea.managementRecipientNames || 'Leadership'})
                        </p>
                        <StatusBadge status={idea.managementDecision || 'Pending Management Review'} />
                      </div>
                      {idea.managementShareNote && (
                        <p className="text-xs text-violet-900/90">
                          <strong>HR Note to Management:</strong> {idea.managementShareNote}
                        </p>
                      )}
                      {idea.managementFeedback && (
                        <p className="text-xs text-indigo-950 bg-white/80 border border-violet-200/80 rounded-lg p-2.5">
                          <strong>Management Remarks:</strong> {idea.managementFeedback}
                        </p>
                      )}
                      <p className="text-[11px] text-violet-600">
                        Escalated by {idea.managementSharedByName || 'HR'} on {formatDateTime(idea.managementSharedAt)}
                      </p>
                    </div>
                  )}

                  {/* Latest HR Response Callout */}
                  {idea.hrResponse && (
                    <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-blue-600" />
                          Latest HR Response ({idea.hrRespondedByName || 'HR Team'})
                        </p>
                        <span className="text-[11px] text-blue-700">{formatDateTime(idea.hrRespondedAt)}</span>
                      </div>
                      <p className="text-sm text-navy-900 whitespace-pre-line">{idea.hrResponse}</p>
                    </div>
                  )}

                  {/* Conversation Thread & Quick Follow-up */}
                  <div className="pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedThreads((prev) => ({ ...prev, [idea._id]: !prev[idea._id] }))
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-800 hover:text-blue-600"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      {threadOpen ? 'Hide' : 'Open'} Discussion &amp; Follow-up ({responses.length})
                      {threadOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {threadOpen && (
                      <div className="mt-3 space-y-3">
                        {responses.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">
                            No messages yet. HR has been notified and will respond shortly — you can also add extra details below.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {responses.map((r) => (
                              <div
                                key={r._id}
                                className={`p-3 rounded-xl text-xs border ${
                                  r.isManagementUpdate
                                    ? 'bg-violet-50/70 border-violet-200 text-violet-950'
                                    : r.respondedByRole === 'hr'
                                    ? 'bg-blue-50/60 border-blue-200 text-navy-900'
                                    : 'bg-slate-50 border-slate-200 text-slate-800 ml-6'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 mb-1">
                                  <span className="font-bold">
                                    {r.respondedByName}{' '}
                                    <span className="font-normal text-slate-500">
                                      ({r.isManagementUpdate ? 'Management Escalation' : r.respondedByRole === 'hr' ? 'HR' : 'You'})
                                    </span>
                                  </span>
                                  <span className="text-[10px] text-slate-400">{formatDateTime(r.createdAt)}</span>
                                </div>
                                <p className="whitespace-pre-line leading-relaxed">{r.message}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex gap-2">
                          <input
                            value={replyDrafts[idea._id] || ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [idea._id]: e.target.value }))
                            }
                            placeholder="Add a follow-up note or clarification for HR..."
                            className="input-field flex-1 text-xs"
                          />
                          <button
                            type="button"
                            disabled={replyingId === idea._id}
                            onClick={() => handleFollowUp(idea._id)}
                            className="btn-secondary text-xs shrink-0"
                          >
                            <CornerDownRight className="w-3.5 h-3.5" />
                            {replyingId === idea._id ? 'Sending...' : 'Reply'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
