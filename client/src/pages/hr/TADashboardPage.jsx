import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  UserPlus,
  SearchCheck,
  CalendarClock,
  Award,
  FileCheck2,
  Clock,
  UserCheck,
  ClipboardList,
  ArrowRight,
  FileText,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import api from '../../services/api';
import { LoadingSpinner, PageHeader, StatCard, SourceBadge, StatusBadge } from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate, formatINR } from '../../utils/formatters';

const PIE_COLORS = ['#0F2942', '#00B4BD', '#2563EB', '#6366F1'];

export default function TADashboardPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboards/hr')
      .then((res) => setData(res.data.data))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading Talent Acquisition analytics..." />;
  if (!data) return null;

  const { stats, charts, pendingActions } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="TA Dashboard (Talent Acquisition)"
        subtitle="End-to-end hiring pipeline KPIs, screening & interview queues, sourcing channels, and conversion analytics"
        actions={
          <>
            <Link to="/hr/pipeline" className="btn-secondary">
              Open Kanban Pipeline
            </Link>
            <Link to="/hr/candidates?add=true" className="btn-primary">
              <UserPlus className="w-4 h-4" /> Add Candidate
            </Link>
          </>
        }
      />

      {/* First 9 Recruitment & Hiring Pipeline KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard label="Total Candidates" value={stats.totalCandidates} icon={Users} accent="navy" onClick={() => navigate('/hr/candidates')} />
        <StatCard label="New Applications" value={stats.newApplications} icon={UserPlus} accent="blue" onClick={() => navigate('/hr/candidates?stage=New+Application')} />
        <StatCard label="Screening" value={stats.screening} icon={SearchCheck} accent="teal" onClick={() => navigate('/hr/candidates?stage=Screening')} />
        <StatCard
          label="Interviews Scheduled"
          value={stats.interviewsScheduled}
          icon={CalendarClock}
          accent="violet"
          onClick={() =>
            navigate('/hr/candidates?stage=Interview+Scheduled,Technical+Interview,HR+Interview,Management+Interview')
          }
        />
        <StatCard label="Selected Candidates" value={stats.selectedCandidates} icon={Award} accent="emerald" onClick={() => navigate('/hr/candidates?stage=Selected')} />
        <StatCard label="Offers Sent" value={stats.offersSent} icon={FileCheck2} accent="blue" onClick={() => navigate('/hr/offers')} />
        <StatCard label="Joining Pending" value={stats.joiningPending} icon={Clock} accent="amber" onClick={() => navigate('/hr/candidates?stage=Joining+Pending')} />
        <StatCard label="Employees Joined" value={stats.employeesJoined} icon={UserCheck} accent="emerald" onClick={() => navigate('/hr/candidates?stage=Joined')} />
        <StatCard label="Onboarding Pending" value={stats.onboardingPending} icon={ClipboardList} accent="amber" onClick={() => navigate('/hr/onboarding')} />
      </div>

      {/* TA Pending Action Queues (Screening, Interviews, Offers) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* 1. Awaiting Screening */}
        <div className="card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
              <SearchCheck className="w-4 h-4 text-blue-600" /> Awaiting Screening
            </h3>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
              {pendingActions.awaitingScreening.length}
            </span>
          </div>
          <div className="space-y-2.5 flex-1">
            {pendingActions.awaitingScreening.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No applications awaiting screening.</p>
            ) : (
              pendingActions.awaitingScreening.map((c) => (
                <Link
                  key={c._id}
                  to={`/hr/candidates/${c._id}`}
                  className="block p-2.5 rounded-lg border border-slate-100 hover:border-blue-200 hover:bg-blue-50/30 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-navy-900 truncate">{c.name}</span>
                    <SourceBadge source={c.source} />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {c.applyingPosition} &bull; {c.department}
                  </p>
                </Link>
              ))
            )}
          </div>
          <Link to="/hr/candidates?stage=New+Application" className="mt-3 text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1">
            Screen applications <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 2. Upcoming Interviews */}
        <div className="card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-violet-600" /> Upcoming Interviews
            </h3>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-violet-50 text-violet-700">
              {pendingActions.upcomingInterviews.length}
            </span>
          </div>
          <div className="space-y-2.5 flex-1">
            {pendingActions.upcomingInterviews.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No upcoming interviews scheduled.</p>
            ) : (
              pendingActions.upcomingInterviews.map((iv) => (
                <div key={iv._id} className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-navy-900 truncate">{iv.candidateName}</span>
                    <span className="text-[11px] font-semibold text-violet-700">{formatDate(iv.interviewDate)}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {iv.round} &bull; {iv.interviewTime} ({iv.mode})
                  </p>
                </div>
              ))
            )}
          </div>
          <Link to="/hr/interviews" className="mt-3 text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1">
            Manage interviews <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 3. Offers Awaiting Approval */}
        <div className="card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-cyan-700" /> Offers Awaiting Approval
            </h3>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-800">
              {pendingActions.offersAwaitingApproval.length}
            </span>
          </div>
          <div className="space-y-2.5 flex-1">
            {pendingActions.offersAwaitingApproval.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No pending offer approvals.</p>
            ) : (
              pendingActions.offersAwaitingApproval.map((o) => (
                <div key={o._id} className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-navy-900 truncate">{o.candidateName}</span>
                    <StatusBadge status={o.status} />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {o.candidateId} &bull; {o.designation} &bull; {formatINR(o.ctc)}
                  </p>
                </div>
              ))
            )}
          </div>
          <Link to="/hr/offers" className="mt-3 text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1">
            Review & approve offers <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* TA Recruitment & Pipeline Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h3 className="text-sm font-bold text-navy-900 mb-4">Monthly Recruitment Activity</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlyRecruitment}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="applications" name="Applications" fill="#0F2942" radius={[4, 4, 0, 0]} />
                <Bar dataKey="selected" name="Selected" fill="#2563EB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="joined" name="Joined" fill="#00B4BD" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-bold text-navy-900 mb-4">Recruitment Source Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.sourceDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={88}
                  paddingAngle={4}
                  label={({ name, percent }) => `${name} (${Math.round(percent * 100)}%)`}
                >
                  {charts.sourceDistribution.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-bold text-navy-900 mb-4">Agency-wise Recruitment Performance</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.agencyWiseRecruitment}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="agency" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="submitted" name="Submitted" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="selected" name="Selected" fill="#00B4BD" radius={[4, 4, 0, 0]} />
                <Bar dataKey="joined" name="Joined" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-bold text-navy-900 mb-4">Employee Referral Performance</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.referralPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="employee" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="referrals" name="Referrals" fill="#0F2942" radius={[4, 4, 0, 0]} />
                <Bar dataKey="selected" name="Selected" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="joined" name="Joined" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-bold text-navy-900 mb-4">Department-wise Hiring</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.departmentHiring} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="department" width={135} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="total" name="Candidates" fill="#0F2942" radius={[0, 4, 4, 0]} />
                <Bar dataKey="selected" name="Selected" fill="#2563EB" radius={[0, 4, 4, 0]} />
                <Bar dataKey="joined" name="Joined" fill="#00B4BD" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-bold text-navy-900 mb-4">Selection Conversion Funnel (%)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.selectionConversion}>
                <defs>
                  <linearGradient id="taConvGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00B4BD" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#00B4BD" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="step" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val, name) => (name === 'rate' ? `${val}%` : val)} />
                <Area type="monotone" dataKey="rate" name="Conversion Rate" stroke="#0891B2" strokeWidth={2.5} fill="url(#taConvGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Full 14-Stage Candidate Pipeline Analytics */}
      <div className="card p-5">
        <h3 className="text-sm font-bold text-navy-900 mb-4">Candidate Pipeline Analytics (All 14 Stages)</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.pipelineAnalytics} margin={{ bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="shortLabel" angle={-30} textAnchor="end" interval={0} tick={{ fontSize: 10 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" name="Candidates" fill="#0F2942" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
