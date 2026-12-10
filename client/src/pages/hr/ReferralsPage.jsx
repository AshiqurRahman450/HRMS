import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award } from 'lucide-react';
import api from '../../services/api';
import { EmptyState, LoadingSpinner, Modal, PageHeader, StageBadge, StatusBadge } from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate, formatINR } from '../../utils/formatters';

export default function ReferralsPage() {
  const toast = useToast();
  const [referrals, setReferrals] = useState([]);
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rewardModal, setRewardModal] = useState(null);
  const [rewardForm, setRewardForm] = useState({ rewardStatus: 'Approved', rewardAmount: 10000, rewardNotes: '' });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/referrals');
      setReferrals(res.data.data || []);
      setPolicy(res.data.referralPolicy);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openReward = (r) => {
    setRewardModal(r);
    setRewardForm({
      rewardStatus: r.rewardStatus === 'Not Eligible' ? 'Approved' : r.rewardStatus,
      rewardAmount: r.rewardAmount || policy?.rewardAmount || 10000,
      rewardNotes: r.rewardNotes || '',
    });
  };

  const handleSaveReward = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/referrals/${rewardModal._id}/reward`, rewardForm);
      toast.success('Referral reward updated and employee notified.');
      setRewardModal(null);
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
        title="Employee Referral Management"
        subtitle={
          policy?.enabled
            ? `Active Policy: ${formatINR(policy.rewardAmount)} per successful hire — ${policy.payoutCondition}`
            : 'Track employee referrals and manage incentive approvals'
        }
      />

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : referrals.length === 0 ? (
          <EmptyState title="No employee referrals yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Referred Candidate</th>
                  <th className="py-3.5 px-4">Referred By</th>
                  <th className="py-3.5 px-4">Role & Stage</th>
                  <th className="py-3.5 px-4">Reward Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {referrals.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <Link
                        to={`/hr/candidates/${r.candidateRef?._id || r.candidateRef}`}
                        className="font-bold text-navy-900 hover:text-blue-700"
                      >
                        {r.candidateName}
                      </Link>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {r.candidateId ? (
                          <span className="font-mono text-teal-700 font-semibold">{r.candidateId}</span>
                        ) : (
                          'Pending Screening'
                        )}{' '}
                        &bull; {formatDate(r.createdAt)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800">{r.referredByName}</p>
                      <p className="text-xs text-slate-500">{r.employeeRef?.employeeId || 'Employee'}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-800">{r.applyingPosition}</p>
                      <div className="mt-1">
                        <StageBadge stage={r.currentStage} />
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={r.rewardStatus} />
                      <p className="text-xs font-bold text-navy-900 mt-1">{formatINR(r.rewardAmount)}</p>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => openReward(r)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-50 hover:bg-navy-100 text-navy-800 text-xs font-semibold"
                      >
                        <Award className="w-3.5 h-3.5" /> Manage Reward
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={Boolean(rewardModal)} onClose={() => setRewardModal(null)} title={`Referral Incentive — ${rewardModal?.referredByName}`} maxWidth="max-w-md">
        <form onSubmit={handleSaveReward} className="space-y-4">
          <div>
            <label className="label-text">Reward Status</label>
            <select
              value={rewardForm.rewardStatus}
              onChange={(e) => setRewardForm({ ...rewardForm, rewardStatus: e.target.value })}
              className="input-field"
            >
              <option value="Not Eligible">Not Eligible</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Paid">Paid</option>
            </select>
          </div>
          <div>
            <label className="label-text">Reward Amount (INR)</label>
            <input
              type="number"
              value={rewardForm.rewardAmount}
              onChange={(e) => setRewardForm({ ...rewardForm, rewardAmount: Number(e.target.value) })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Notes</label>
            <textarea
              rows={2}
              value={rewardForm.rewardNotes}
              onChange={(e) => setRewardForm({ ...rewardForm, rewardNotes: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRewardModal(null)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Update Reward'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
