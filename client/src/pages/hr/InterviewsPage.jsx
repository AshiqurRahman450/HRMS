import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarPlus, Star, Edit3, Video, MapPin, Phone } from 'lucide-react';
import api from '../../services/api';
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
  INTERVIEW_MODES,
  INTERVIEW_RESULTS,
  INTERVIEW_ROUNDS,
  toInputDate,
} from '../../utils/formatters';

export default function InterviewsPage() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const preselectCandidateId = searchParams.get('candidateId') || '';
  const handledPreselectRef = useRef('');

  const [interviews, setInterviews] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resultFilter, setResultFilter] = useState('all');

  const [scheduleOpen, setScheduleOpen] = useState(Boolean(preselectCandidateId));
  const [schedForm, setSchedForm] = useState({
    candidateRef: preselectCandidateId,
    round: 'Technical Interview',
    interviewDate: toInputDate(new Date(Date.now() + 86400000)),
    interviewTime: '11:00 AM',
    mode: 'In-Person',
    locationOrLink: 'Alpha Elevators HQ, Anna Nagar East, Chennai',
    interviewerName: '',
    interviewerDesignation: '',
    remarks: '',
    shareFeedbackWithAgency: true,
    sendNotificationEmail: true,
  });

  const [evalModal, setEvalModal] = useState(null);
  const [evalForm, setEvalForm] = useState({
    interviewDate: '',
    interviewTime: '',
    mode: 'In-Person',
    locationOrLink: '',
    technicalRating: 4,
    communicationRating: 4,
    overallRating: 4,
    result: 'Selected',
    remarks: '',
    shareFeedbackWithAgency: true,
    syncCandidateStage: true,
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [ivRes, candRes] = await Promise.all([
        api.get(`/interviews?limit=50${resultFilter !== 'all' ? `&result=${resultFilter}` : ''}`),
        api.get('/candidates?limit=500'),
      ]);
      setInterviews(ivRes.data.data || []);
      // Only candidates that have moved past New Application (have Candidate ID) can be interviewed
      let eligible = (candRes.data.data || []).filter((c) => Boolean(c.candidateId));

      if (preselectCandidateId) {
        let match = eligible.find((c) => String(c._id) === String(preselectCandidateId));
        if (!match) {
          try {
            const singleRes = await api.get(`/candidates/${preselectCandidateId}`);
            const singleCand = singleRes.data?.data?.candidate;
            if (singleCand && singleCand.candidateId) {
              eligible = [singleCand, ...eligible];
              match = singleCand;
            }
          } catch {
            // ignore if invalid ID
          }
        }
        if (match && handledPreselectRef.current !== preselectCandidateId) {
          handledPreselectRef.current = preselectCandidateId;
          setSchedForm((prev) => ({ ...prev, candidateRef: match._id }));
          setScheduleOpen(true);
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
  }, [resultFilter, preselectCandidateId]);

  const handleSchedule = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/interviews', schedForm);
      toast.success('Interview scheduled and notifications dispatched.');
      setScheduleOpen(false);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const openEval = (iv) => {
    setEvalModal(iv);
    setEvalForm({
      interviewDate: toInputDate(iv.interviewDate),
      interviewTime: iv.interviewTime,
      mode: iv.mode,
      locationOrLink: iv.locationOrLink,
      technicalRating: iv.technicalRating || 4,
      communicationRating: iv.communicationRating || 4,
      overallRating: iv.overallRating || 4,
      result: iv.result === 'Pending' ? 'Selected' : iv.result,
      remarks: iv.remarks || '',
      shareFeedbackWithAgency: iv.shareFeedbackWithAgency ?? true,
      syncCandidateStage: true,
    });
  };

  const handleUpdateInterview = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/interviews/${evalModal._id}`, evalForm);
      toast.success('Interview evaluation saved.');
      setEvalModal(null);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Interview Scheduling & Evaluation"
        subtitle="Schedule multi-round interviews, record technical & communication ratings, and send automated invites"
        actions={
          <button onClick={() => setScheduleOpen(true)} className="btn-primary">
            <CalendarPlus className="w-4 h-4" /> Schedule Interview
          </button>
        }
      />

      {/* Result Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {['all', ...INTERVIEW_RESULTS].map((r) => (
          <button
            key={r}
            onClick={() => setResultFilter(r)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              resultFilter === r
                ? 'bg-navy-800 text-white border-navy-800'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {r === 'all' ? 'All Interviews' : r}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : interviews.length === 0 ? (
          <EmptyState
            title="No interviews found"
            description="Schedule an interview for any screened candidate to begin evaluation."
            action={
              <button onClick={() => setScheduleOpen(true)} className="btn-primary">
                <CalendarPlus className="w-4 h-4" /> Schedule Interview
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Candidate</th>
                  <th className="py-3.5 px-4">Round & Schedule</th>
                  <th className="py-3.5 px-4">Interviewer</th>
                  <th className="py-3.5 px-4">Ratings</th>
                  <th className="py-3.5 px-4">Result</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {interviews.map((iv) => (
                  <tr key={iv._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <Link
                        to={`/hr/candidates/${iv.candidateRef?._id || iv.candidateRef}`}
                        className="font-bold text-navy-900 hover:text-blue-700"
                      >
                        {iv.candidateName}
                      </Link>
                      <p className="text-xs text-slate-500 mt-0.5">
                        <span className="font-mono font-semibold text-teal-700">{iv.candidateId}</span> &bull; {iv.position}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800">
                        R{iv.roundNumber}: {iv.round}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatDate(iv.interviewDate)} &bull; {iv.interviewTime}
                      </p>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5 truncate max-w-[240px]">
                        {iv.mode === 'Video Call' ? (
                          <Video className="w-3 h-3" />
                        ) : iv.mode === 'Phone' ? (
                          <Phone className="w-3 h-3" />
                        ) : (
                          <MapPin className="w-3 h-3" />
                        )}
                        {iv.locationOrLink}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-800">{iv.interviewerName}</p>
                      <p className="text-xs text-slate-500">{iv.interviewerDesignation}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {iv.overallRating ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                            <Star className="w-3.5 h-3.5 fill-amber-400" /> {iv.overallRating}/5 Overall
                          </span>
                          <p className="text-[11px] text-slate-500">
                            Tech: {iv.technicalRating} &bull; Comm: {iv.communicationRating}
                          </p>
                        </div>
                      ) : (
                        <span className="text-slate-400">Not evaluated</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={iv.result} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => openEval(iv)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-50 hover:bg-navy-100 text-navy-800 text-xs font-semibold"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Evaluate / Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Schedule Interview Modal */}
      <Modal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        title="Schedule Candidate Interview"
        subtitle="Only candidates with a generated Candidate ID (Screened or above) appear below"
      >
        <form onSubmit={handleSchedule} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label-text">Candidate *</label>
              <select
                required
                value={schedForm.candidateRef}
                onChange={(e) => setSchedForm({ ...schedForm, candidateRef: e.target.value })}
                className="input-field"
              >
                <option value="">Select screened candidate...</option>
                {candidates.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.candidateId} — {c.name} ({c.applyingPosition}) [{c.currentStage}]
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Interview Round *</label>
              <select
                value={schedForm.round}
                onChange={(e) => setSchedForm({ ...schedForm, round: e.target.value })}
                className="input-field"
              >
                {INTERVIEW_ROUNDS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Interview Mode *</label>
              <select
                value={schedForm.mode}
                onChange={(e) => setSchedForm({ ...schedForm, mode: e.target.value })}
                className="input-field"
              >
                {INTERVIEW_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Interview Date *</label>
              <input
                type="date"
                required
                value={schedForm.interviewDate}
                onChange={(e) => setSchedForm({ ...schedForm, interviewDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Interview Time *</label>
              <input
                required
                placeholder="e.g., 11:00 AM"
                value={schedForm.interviewTime}
                onChange={(e) => setSchedForm({ ...schedForm, interviewTime: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">Location / Video Meeting Link *</label>
              <input
                required
                value={schedForm.locationOrLink}
                onChange={(e) => setSchedForm({ ...schedForm, locationOrLink: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Interviewer Name *</label>
              <input
                required
                placeholder="e.g., Arjun Sundaram"
                value={schedForm.interviewerName}
                onChange={(e) => setSchedForm({ ...schedForm, interviewerName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Interviewer Designation *</label>
              <input
                required
                placeholder="e.g., Senior Elevator Engineer"
                value={schedForm.interviewerDesignation}
                onChange={(e) => setSchedForm({ ...schedForm, interviewerDesignation: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">Instructions / Remarks</label>
              <textarea
                rows={2}
                value={schedForm.remarks}
                onChange={(e) => setSchedForm({ ...schedForm, remarks: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-xs text-slate-700 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={schedForm.sendNotificationEmail}
                onChange={(e) => setSchedForm({ ...schedForm, sendNotificationEmail: e.target.checked })}
                className="rounded border-slate-300"
              />
              Send interview invitation email to candidate
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={schedForm.shareFeedbackWithAgency}
                onChange={(e) => setSchedForm({ ...schedForm, shareFeedbackWithAgency: e.target.checked })}
                className="rounded border-slate-300"
              />
              Share interview schedule & feedback with agency
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setScheduleOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Scheduling...' : 'Confirm Interview Schedule'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Evaluate / Reschedule Modal */}
      <Modal
        open={Boolean(evalModal)}
        onClose={() => setEvalModal(null)}
        title={`Evaluate Interview — ${evalModal?.candidateName}`}
        subtitle={`${evalModal?.round} (${evalModal?.candidateId})`}
      >
        <form onSubmit={handleUpdateInterview} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Technical Rating (1-5)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="5"
                value={evalForm.technicalRating}
                onChange={(e) => setEvalForm({ ...evalForm, technicalRating: Number(e.target.value) })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Communication (1-5)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="5"
                value={evalForm.communicationRating}
                onChange={(e) => setEvalForm({ ...evalForm, communicationRating: Number(e.target.value) })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Overall Rating (1-5)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="5"
                value={evalForm.overallRating}
                onChange={(e) => setEvalForm({ ...evalForm, overallRating: Number(e.target.value) })}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Interview Result *</label>
              <select
                value={evalForm.result}
                onChange={(e) => setEvalForm({ ...evalForm, result: e.target.value })}
                className="input-field"
              >
                {INTERVIEW_RESULTS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Reschedule Date (if needed)</label>
              <input
                type="date"
                value={evalForm.interviewDate}
                onChange={(e) => setEvalForm({ ...evalForm, interviewDate: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="label-text">Interviewer Feedback & Remarks</label>
            <textarea
              rows={3}
              value={evalForm.remarks}
              onChange={(e) => setEvalForm({ ...evalForm, remarks: e.target.value })}
              className="input-field"
            />
          </div>

          <div className="flex flex-col gap-2 text-xs text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={evalForm.syncCandidateStage}
                onChange={(e) => setEvalForm({ ...evalForm, syncCandidateStage: e.target.checked })}
              />
              Automatically update candidate stage when Result is Selected or Rejected
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={evalForm.shareFeedbackWithAgency}
                onChange={(e) => setEvalForm({ ...evalForm, shareFeedbackWithAgency: e.target.checked })}
              />
              Share feedback summary with recruitment agency (if applicable)
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setEvalModal(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Evaluation'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
