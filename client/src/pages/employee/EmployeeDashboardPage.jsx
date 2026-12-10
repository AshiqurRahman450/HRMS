import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Share2,
  SearchCheck,
  CheckCircle2,
  Award,
  UserCheck,
  UserPlus,
  Gift,
} from 'lucide-react';
import api from '../../services/api';
import {
  EmptyState,
  LoadingSpinner,
  PageHeader,
  StageBadge,
  StatCard,
  StatusBadge,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate, formatINR } from '../../utils/formatters';

export default function EmployeeDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboards/employee')
      .then((res) => setData(res.data.data))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your employee dashboard..." />;
  if (!data) return null;

  const { stats, referrals, referralPolicy } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.name}`}
        subtitle={`${user?.employeeRef?.employeeId || 'Employee'} • ${user?.designation || ''} (${user?.department || ''})`}
        actions={
          <Link to="/employee/refer" className="btn-primary">
            <UserPlus className="w-4 h-4" /> Add Referral
          </Link>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard label="Total Referrals" value={stats.totalReferrals} icon={Share2} accent="navy" />
        <StatCard label="Under Screening" value={stats.underScreening} icon={SearchCheck} accent="blue" />
        <StatCard label="Shortlisted" value={stats.shortlisted} icon={CheckCircle2} accent="violet" />
        <StatCard label="Selected" value={stats.selected} icon={Award} accent="teal" />
        <StatCard label="Joined" value={stats.joined} icon={UserCheck} accent="emerald" />
        <StatCard label="Rewards Earned" value={formatINR(stats.rewardsEarned)} icon={Gift} accent="amber" />
      </div>

      {/* Referral Incentive Banner */}
      {referralPolicy?.enabled && (
        <div className="card p-5 bg-gradient-to-r from-navy-800 to-navy-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-tealbrand-500/20 text-tealbrand-400">
              <Gift className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold">
                Alpha Elevators Referral Reward Program — Earn {formatINR(referralPolicy.rewardAmount)} per Hire!
              </h3>
              <p className="text-xs text-slate-300 mt-1">{referralPolicy.payoutCondition}</p>
            </div>
          </div>
          <Link to="/employee/refer" className="btn-accent bg-tealbrand-500 hover:bg-tealbrand-600 text-navy-950 font-bold shrink-0">
            <UserPlus className="w-4 h-4" /> Refer Someone Now
          </Link>
        </div>
      )}

      {/* Referral History */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-navy-900">Your Referral History & Live Status</h3>
          <Link to="/employee/referrals" className="text-xs font-semibold text-blue-600 hover:underline">
            View Full Tracker
          </Link>
        </div>
        {referrals.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No referrals submitted yet"
              description="Know a talented elevator technician, engineer, or operations specialist? Submit a referral today!"
              action={
                <Link to="/employee/refer" className="btn-primary">
                  <UserPlus className="w-4 h-4" /> Submit First Referral
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Candidate & ID</th>
                  <th className="py-3 px-4">Position & Dept</th>
                  <th className="py-3 px-4">Current Stage</th>
                  <th className="py-3 px-4">Submitted On</th>
                  <th className="py-3 px-4">Reward Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {referrals.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-bold text-navy-900">{r.candidateName}</p>
                      <p className="text-xs text-slate-500">
                        {r.candidateId ? (
                          <span className="font-mono font-semibold text-teal-700">{r.candidateId}</span>
                        ) : (
                          'Awaiting Screening ID'
                        )}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-800">{r.applyingPosition}</p>
                      <p className="text-xs text-slate-500">{r.department}</p>
                    </td>
                    <td className="py-3 px-4">
                      <StageBadge stage={r.currentStage} />
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">{formatDate(r.createdAt)}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={r.rewardStatus} />
                      <p className="text-xs font-semibold text-slate-700 mt-0.5">{formatINR(r.rewardAmount)}</p>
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
