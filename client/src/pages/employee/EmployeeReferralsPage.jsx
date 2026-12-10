import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import api from '../../services/api';
import { EmptyState, LoadingSpinner, PageHeader, StageBadge, StatusBadge } from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate, formatINR } from '../../utils/formatters';

export default function EmployeeReferralsPage() {
  const toast = useToast();
  const [referrals, setReferrals] = useState([]);
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/referrals')
      .then((res) => {
        setReferrals(res.data.data || []);
        setPolicy(res.data.referralPolicy);
      })
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Referrals & Rewards"
        subtitle={policy?.enabled ? `Referral incentive: ${formatINR(policy.rewardAmount)} — ${policy.payoutCondition}` : 'Track every candidate you have referred'}
        actions={
          <Link to="/employee/refer" className="btn-primary">
            <UserPlus className="w-4 h-4" /> Add Referral
          </Link>
        }
      />

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : referrals.length === 0 ? (
          <EmptyState
            title="You haven't referred anyone yet"
            description="Click Add Referral to submit your first candidate referral."
            action={
              <Link to="/employee/refer" className="btn-primary">
                <UserPlus className="w-4 h-4" /> Add Referral
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Candidate</th>
                  <th className="py-3.5 px-4">Candidate ID</th>
                  <th className="py-3.5 px-4">Position & Department</th>
                  <th className="py-3.5 px-4">Current Stage</th>
                  <th className="py-3.5 px-4">Joining Status</th>
                  <th className="py-3.5 px-4">Reward Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {referrals.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-navy-900">{r.candidateName}</p>
                      <p className="text-xs text-slate-500">{r.candidateEmail}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-teal-700">
                      {r.candidateId || <span className="text-slate-400 font-sans font-normal italic">At Screening</span>}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-800">{r.applyingPosition}</p>
                      <p className="text-xs text-slate-500">{r.department}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <StageBadge stage={r.currentStage} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {r.candidateRef?.joiningDate ? (
                        <div>
                          <p className="font-semibold">{formatDate(r.candidateRef.joiningDate)}</p>
                          <p className="text-slate-400">{r.candidateRef.joiningStatus}</p>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={r.rewardStatus} />
                      <p className="text-xs font-bold text-navy-900 mt-1">{formatINR(r.rewardAmount)}</p>
                      {r.rewardNotes && <p className="text-[11px] text-slate-500 mt-0.5">{r.rewardNotes}</p>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
