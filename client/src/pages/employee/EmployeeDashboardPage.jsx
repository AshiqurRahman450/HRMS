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
  Lightbulb,
  Mic,
  BookOpen,
  ArrowRight,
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

  const { stats, referrals, referralPolicy, latestMagazine } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.name}`}
        subtitle={`${user?.employeeRef?.employeeId || 'Employee'} • ${user?.designation || ''} (${user?.department || ''})`}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/employee/ideas" className="btn-secondary border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900">
              <Lightbulb className="w-4 h-4 text-amber-600" /> Share an Idea
            </Link>
            <Link to="/employee/refer" className="btn-primary">
              <UserPlus className="w-4 h-4" /> Add Referral
            </Link>
          </div>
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

      {/* Latest Management Magazine Spotlight */}
      {latestMagazine && (
        <div className="card p-5 bg-gradient-to-r from-[#0B1F36] via-[#0F2942] to-[#0E4A5C] text-white border-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="p-2.5 rounded-xl bg-tealbrand-500/20 border border-tealbrand-400/30 text-tealbrand-300 shrink-0">
              <BookOpen className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full bg-tealbrand-500/25 text-tealbrand-300">
                  ALPHA PULSE MAGAZINE • ISSUE #{String(latestMagazine.issueNumber).padStart(2, '0')}
                </span>
                <span className="text-[11px] text-slate-300">{latestMagazine.editionLabel}</span>
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-white truncate">
                {latestMagazine.headline}
              </h3>
              {latestMagazine.subheadline && (
                <p className="text-xs text-slate-300 mt-0.5 line-clamp-1">{latestMagazine.subheadline}</p>
              )}
            </div>
          </div>
          <Link
            to="/employee/magazine"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-tealbrand-500 hover:bg-tealbrand-400 text-navy-950 font-bold text-xs shrink-0 transition-colors"
          >
            Read Magazine <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Innovative & Crazy Ideas Quick Access Banner */}
      <div className="card p-5 bg-gradient-to-r from-indigo-50 via-teal-50/70 to-amber-50/70 border-teal-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-navy-800 text-tealbrand-400 shrink-0">
            <Lightbulb className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-navy-900">
              Have an Innovative or Crazy Idea? Share via Note or Voice!
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Drop a quick text note or record a voice memo directly to HR. HR responds to every idea and easily shares standout ideas with Management!
            </p>
          </div>
        </div>
        <Link to="/employee/ideas" className="btn-primary shrink-0">
          <Mic className="w-4 h-4" /> Share Idea Now
        </Link>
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
