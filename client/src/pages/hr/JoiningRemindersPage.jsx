import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BellRing,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  ClipboardCheck,
  History,
} from 'lucide-react';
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
  formatDateTime,
  REMINDER_ACTIONS,
  toInputDate,
} from '../../utils/formatters';

export default function JoiningRemindersPage() {
  const toast = useToast();
  const [reminders, setReminders] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  const [actionModal, setActionModal] = useState(null);
  const [actionForm, setActionForm] = useState({
    action: 'Confirm Joining',
    newJoiningDate: '',
    notes: '',
  });
  const [historyModal, setHistoryModal] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reminders');
      setReminders(res.data.data || []);
      setAlerts(res.data.joiningAlerts || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRunCheckNow = async () => {
    setChecking(true);
    try {
      const res = await api.post('/reminders/check-now');
      toast.success(res.data.message);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setChecking(false);
    }
  };

  const openActionModal = (rem) => {
    setActionModal(rem);
    setActionForm({
      action: 'Confirm Joining',
      newJoiningDate: toInputDate(new Date(new Date(rem.joiningDate).getTime() + 7 * 86400000)),
      notes: '',
    });
  };

  const handleApplyAction = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post(`/reminders/${actionModal._id}/action`, actionForm);
      toast.success(res.data.message);
      setActionModal(null);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const needsNewDate =
    actionForm.action === 'Candidate Requested Postponement' || actionForm.action === 'Reschedule Joining Date';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Two-Day Joining Reminders & Verification"
        subtitle="Automated cron scheduler alerts HR two days before each candidate's joining date to confirm arrival"
        actions={
          <button onClick={handleRunCheckNow} disabled={checking} className="btn-primary">
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            {checking ? 'Scanning Reminders...' : 'Run Reminder Check Now'}
          </button>
        }
      />

      {/* Joining Pending / Not Confirmed Alert Banner */}
      {alerts.length > 0 && (
        <div className="card p-5 border-amber-300 bg-amber-50/60">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-sm mb-3">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <span>Joining Pending Alerts ({alerts.length} candidate(s) requiring HR confirmation)</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {alerts.map((a) => (
              <div key={a._id} className="bg-white rounded-xl p-3.5 border border-amber-200 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <Link to={`/hr/candidates/${a._id}`} className="font-bold text-sm text-navy-900 hover:underline">
                    {a.name}
                  </Link>
                  <StatusBadge status={a.joiningStatus} />
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  <span className="font-mono text-teal-700 font-semibold">{a.candidateId}</span> &bull; {a.applyingPosition}
                </p>
                <p className="text-xs text-amber-900 mt-1">
                  Expected DOJ: <strong>{formatDate(a.joiningDate)}</strong> &bull; {a.mobile}
                </p>
                {a.joiningRemarks && <p className="text-[11px] text-slate-500 mt-1 italic">{a.joiningRemarks}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reminders Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : reminders.length === 0 ? (
          <EmptyState
            title="No joining reminders scheduled"
            description="When an offer letter is sent or accepted with a joining date, a 2-day reminder is scheduled automatically."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Candidate</th>
                  <th className="py-3.5 px-4">Joining Date & Reminder Date</th>
                  <th className="py-3.5 px-4">Reminder Status</th>
                  <th className="py-3.5 px-4">HR Verification Action</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reminders.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <Link
                        to={`/hr/candidates/${r.candidateRef?._id || r.candidateRef}`}
                        className="font-bold text-navy-900 hover:text-blue-700"
                      >
                        {r.candidateName}
                      </Link>
                      <p className="text-xs text-slate-500 mt-0.5">
                        <span className="font-mono font-semibold text-teal-700">{r.candidateId}</span> &bull;{' '}
                        {r.candidateRef?.mobile}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-navy-900">Joining: {formatDate(r.joiningDate)}</p>
                      <p className="text-xs text-amber-700 flex items-center gap-1 mt-0.5">
                        <BellRing className="w-3.5 h-3.5" /> Reminder: {formatDate(r.scheduledFor)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={r.status} />
                      {r.sentAt && <p className="text-[11px] text-slate-400 mt-1">Triggered: {formatDateTime(r.sentAt)}</p>}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-xs font-bold text-slate-800">{r.hrAction || 'Pending HR Call'}</p>
                      {r.hrActionNotes && <p className="text-[11px] text-slate-500 mt-0.5">{r.hrActionNotes}</p>}
                      {r.rescheduledJoiningDate && (
                        <p className="text-[11px] text-blue-700 font-semibold">
                          Rescheduled to {formatDate(r.rescheduledJoiningDate)}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setHistoryModal(r)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                          title="Execution History"
                        >
                          <History className="w-4 h-4" />
                        </button>
                        {r.status !== 'Superseded' && r.status !== 'Cancelled' && (
                          <button
                            onClick={() => openActionModal(r)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-800 hover:bg-navy-700 text-white text-xs font-semibold"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Verify / Action
                          </button>
                        )}
                        {r.candidateRef?.joiningStatus === 'Confirmed' && (
                          <Link
                            to={`/hr/onboarding?candidateId=${r.candidateRef._id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                          >
                            <ClipboardCheck className="w-3.5 h-3.5" /> Start Onboarding
                          </Link>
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

      {/* HR Verification Action Modal (All 5 Exact Actions) */}
      <Modal
        open={Boolean(actionModal)}
        onClose={() => setActionModal(null)}
        title={`Joining Verification — ${actionModal?.candidateName}`}
        subtitle={`Candidate ID: ${actionModal?.candidateId} • Scheduled Joining: ${formatDate(actionModal?.joiningDate)}`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleApplyAction} className="space-y-4">
          <div>
            <label className="label-text">Select HR Verification Outcome *</label>
            <div className="space-y-2">
              {REMINDER_ACTIONS.map((act) => (
                <label
                  key={act}
                  className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                    actionForm.action === act
                      ? 'border-navy-800 bg-navy-50/70'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="hrAction"
                    value={act}
                    checked={actionForm.action === act}
                    onChange={(e) => setActionForm({ ...actionForm, action: e.target.value })}
                  />
                  <span className="text-sm font-semibold text-navy-900">{act}</span>
                </label>
              ))}
            </div>
          </div>

          {needsNewDate && (
            <div>
              <label className="label-text">New Rescheduled Joining Date *</label>
              <input
                type="date"
                required
                value={actionForm.newJoiningDate}
                onChange={(e) => setActionForm({ ...actionForm, newJoiningDate: e.target.value })}
                className="input-field"
              />
              <p className="text-[11px] text-blue-700 mt-1">
                A new 2-day joining reminder will automatically be scheduled for the updated date.
              </p>
            </div>
          )}

          <div>
            <label className="label-text">Verification Call Remarks</label>
            <textarea
              rows={2}
              value={actionForm.notes}
              onChange={(e) => setActionForm({ ...actionForm, notes: e.target.value })}
              placeholder="Summarize conversation with candidate..."
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActionModal(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Updating...' : 'Record Verification Action'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Execution History Modal */}
      <Modal
        open={Boolean(historyModal)}
        onClose={() => setHistoryModal(null)}
        title="Reminder Execution History"
        subtitle={`${historyModal?.candidateName} (${historyModal?.candidateId})`}
        maxWidth="max-w-lg"
      >
        <div className="space-y-3">
          {(historyModal?.executionHistory || []).map((h, i) => (
            <div key={i} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <div className="flex items-center justify-between">
                <strong className="text-navy-900">{h.outcome}</strong>
                <span className="text-slate-400">{formatDateTime(h.executedAt)}</span>
              </div>
              <p className="text-slate-600 mt-1">{h.message}</p>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
