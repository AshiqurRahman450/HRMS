import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  SearchCheck,
  CheckCircle2,
  CalendarClock,
  Award,
  FileText,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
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
import { extractErrorMessage, formatDate, PIPELINE_STAGES } from '../../utils/formatters';

export default function AgencyDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stageFilter, setStageFilter] = useState('all');

  useEffect(() => {
    api
      .get('/dashboards/agency')
      .then((res) => setData(res.data.data))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading agency partner dashboard..." />;
  if (!data) return null;

  const { stats, stageBreakdown, upcomingInterviews, candidates } = data;
  const filteredCandidates =
    stageFilter === 'all' ? candidates : candidates.filter((c) => c.currentStage === stageFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${user?.agencyRef?.name || 'Recruitment Agency'} Dashboard`}
        subtitle={`Agency Code: ${user?.agencyRef?.agencyCode || '—'} • Track your submitted candidates, interviews, offers, and placements`}
        actions={
          <Link to="/agency/submit" className="btn-primary">
            <UserPlus className="w-4 h-4" /> Submit New Candidate
          </Link>
        }
      />

      {/* All 7 Agency KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3.5">
        <StatCard label="Submitted" value={stats.totalSubmitted} icon={Users} accent="navy" />
        <StatCard label="Screening" value={stats.underScreening} icon={SearchCheck} accent="blue" />
        <StatCard label="Shortlisted" value={stats.shortlisted} icon={CheckCircle2} accent="violet" />
        <StatCard label="Interviews" value={stats.interviewsScheduled} icon={CalendarClock} accent="blue" />
        <StatCard label="Selected" value={stats.selected} icon={Award} accent="teal" />
        <StatCard label="Offers Sent" value={stats.offersReleased} icon={FileText} accent="amber" />
        <StatCard label="Joined" value={stats.joined} icon={UserCheck} accent="emerald" />
      </div>

      {/* Charts + Upcoming Interviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="card p-5 lg:col-span-7">
          <h3 className="text-sm font-bold text-navy-900 mb-4">Your Candidates by Pipeline Stage</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="stage" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Candidates" fill="#0F2942" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5 lg:col-span-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-navy-900">Upcoming Candidate Interviews</h3>
            <Link to="/agency/interviews" className="text-xs font-semibold text-blue-600 hover:underline">
              View all
            </Link>
          </div>
          {upcomingInterviews.length === 0 ? (
            <p className="text-xs text-slate-400 py-10 text-center">No upcoming interviews scheduled.</p>
          ) : (
            <div className="space-y-2.5">
              {upcomingInterviews.map((iv) => (
                <div key={iv._id} className="p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-navy-900">{iv.candidateName}</span>
                    <span className="font-semibold text-blue-700">{formatDate(iv.interviewDate)}</span>
                  </div>
                  <p className="text-slate-500 mt-0.5">
                    {iv.round} &bull; {iv.interviewTime} ({iv.mode})
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Candidate Tracking Table with Status Filters */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-navy-900">Submitted Candidate Tracking</h3>
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="input-field w-auto py-1.5 text-xs"
          >
            <option value="all">Filter by Stage: All ({candidates.length})</option>
            {PIPELINE_STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {filteredCandidates.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No submitted candidates in this filter"
              action={
                <Link to="/agency/submit" className="btn-primary">
                  <UserPlus className="w-4 h-4" /> Submit Candidate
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
                  <th className="py-3 px-4">Position</th>
                  <th className="py-3 px-4">Recruitment Stage</th>
                  <th className="py-3 px-4">Offer Status</th>
                  <th className="py-3 px-4">Expected Joining</th>
                  <th className="py-3 px-4">Joining Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCandidates.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-bold text-navy-900">{c.name}</p>
                      <p className="text-xs text-slate-500">
                        {c.candidateId ? (
                          <span className="font-mono font-bold text-teal-700">{c.candidateId}</span>
                        ) : (
                          'Pending Screening ID'
                        )}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-800">{c.applyingPosition}</p>
                      <p className="text-xs text-slate-500">{c.department}</p>
                    </td>
                    <td className="py-3 px-4 max-w-[260px]">
                      <StageBadge stage={c.currentStage} />
                      {c.sharedFeedback && (
                        <p
                          title={c.sharedFeedback}
                          className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-snug"
                        >
                          {c.sharedFeedback}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={c.offerStatus} />
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{formatDate(c.joiningDate)}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={c.joiningStatus || 'Pending'} />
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
