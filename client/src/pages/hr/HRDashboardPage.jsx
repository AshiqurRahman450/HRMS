import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  UserPlus,
  Briefcase,
  Building2,
  UserCheck,
  ClipboardList,
  ArrowRight,
  Target,
  ClipboardCheck,
  FileCheck2,
  BellRing,
  SearchCheck,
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
} from 'recharts';
import api from '../../services/api';
import { LoadingSpinner, PageHeader, StatCard } from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../utils/formatters';

export default function HRDashboardPage() {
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

  if (loading) return <LoadingSpinner label="Loading Alpha Elevators HR overview..." />;
  if (!data) return null;

  const { stats, charts, pendingActions } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="HR Dashboard"
        subtitle="Executive overview across Workforce, Talent Acquisition, Agencies, and Employee Onboarding"
        actions={
          <>
            <Link to="/hr/ta-dashboard" className="btn-secondary">
              <Target className="w-4 h-4" /> TA Dashboard
            </Link>
            <Link to="/hr/onboarding-dashboard" className="btn-secondary">
              <ClipboardCheck className="w-4 h-4" /> Onboarding Dashboard
            </Link>
            <Link to="/hr/candidates?add=true" className="btn-primary">
              <UserPlus className="w-4 h-4" /> Add Candidate
            </Link>
          </>
        }
      />

      {/* Executive Organization KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard label="Total Employees" value={stats.totalEmployees} icon={Briefcase} accent="navy" onClick={() => navigate('/hr/employees')} />
        <StatCard label="Active Agencies" value={stats.activeAgencies} icon={Building2} accent="teal" onClick={() => navigate('/hr/agencies')} />
        <StatCard label="Total Candidates" value={stats.totalCandidates} icon={Users} accent="blue" onClick={() => navigate('/hr/ta-dashboard')} />
        <StatCard label="Offers Sent" value={stats.offersSent} icon={FileCheck2} accent="violet" onClick={() => navigate('/hr/offers')} />
        <StatCard label="Employees Joined" value={stats.employeesJoined} icon={UserCheck} accent="emerald" onClick={() => navigate('/hr/onboarding-dashboard')} />
        <StatCard label="Onboarding Pending" value={stats.onboardingPending} icon={ClipboardList} accent="amber" onClick={() => navigate('/hr/onboarding-dashboard')} />
      </div>

      {/* Dedicated Workspace Dashboard Cards: TA Dashboard & Onboarding Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* TA Dashboard Hub Card */}
        <div
          onClick={() => navigate('/hr/ta-dashboard')}
          className="card p-6 cursor-pointer hover:border-blue-300 hover:shadow-md transition-all group flex flex-col justify-between"
        >
          <div>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-gradient-to-br from-navy-800 to-blue-700 text-white shadow-sm">
                  <Target className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-navy-900 group-hover:text-blue-700 transition-colors">
                    TA Dashboard (Talent Acquisition)
                  </h2>
                  <p className="text-xs text-slate-500">
                    9 Pipeline KPIs, Screening, Interviews, Offers & 7 Recruitment Graphs
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full shrink-0">
                Open <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 text-center">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-lg font-bold text-navy-900">{stats.newApplications}</p>
                <p className="text-[10px] font-semibold uppercase text-slate-500">New Apps</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-lg font-bold text-teal-700">{stats.screening}</p>
                <p className="text-[10px] font-semibold uppercase text-slate-500">Screening</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-lg font-bold text-violet-700">{stats.interviewsScheduled}</p>
                <p className="text-[10px] font-semibold uppercase text-slate-500">Interviews</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-lg font-bold text-emerald-700">{stats.selectedCandidates}</p>
                <p className="text-[10px] font-semibold uppercase text-slate-500">Selected</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-lg font-bold text-blue-700">{stats.offersSent}</p>
                <p className="text-[10px] font-semibold uppercase text-slate-500">Offers Sent</p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <SearchCheck className="w-3.5 h-3.5 text-blue-600" />
              <strong>{pendingActions.awaitingScreening.length}</strong> awaiting screening &bull;{' '}
              <strong>{pendingActions.upcomingInterviews.length}</strong> upcoming interviews &bull;{' '}
              <strong>{pendingActions.offersAwaitingApproval.length}</strong> offers pending approval
            </span>
          </div>
        </div>

        {/* Onboarding Dashboard Hub Card */}
        <div
          onClick={() => navigate('/hr/onboarding-dashboard')}
          className="card p-6 cursor-pointer hover:border-teal-400 hover:shadow-md transition-all group flex flex-col justify-between"
        >
          <div>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-700 text-white shadow-sm">
                  <ClipboardCheck className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-navy-900 group-hover:text-teal-700 transition-colors">
                    Onboarding Dashboard
                  </h2>
                  <p className="text-xs text-slate-500">
                    Joining Verification, Onboarding Forms, Doc Audits & Employee Conversions
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full shrink-0">
                Open <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-100">
                <p className="text-lg font-bold text-amber-800">{stats.joiningPending}</p>
                <p className="text-[10px] font-semibold uppercase text-amber-700">Joining Pending</p>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                <p className="text-lg font-bold text-emerald-800">{stats.employeesJoined}</p>
                <p className="text-[10px] font-semibold uppercase text-emerald-700">Joined</p>
              </div>
              <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-100">
                <p className="text-lg font-bold text-indigo-800">{stats.onboardingPending}</p>
                <p className="text-[10px] font-semibold uppercase text-indigo-700">OB Pending</p>
              </div>
              <div className="p-2.5 rounded-xl bg-teal-50/70 border border-teal-100">
                <p className="text-lg font-bold text-teal-800">{pendingActions.documentsAwaitingVerification.length}</p>
                <p className="text-[10px] font-semibold uppercase text-teal-700">Docs Verify</p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <BellRing className="w-3.5 h-3.5 text-amber-600" />
              <strong>{pendingActions.joiningReminders.length}</strong> 2-day reminders &bull;{' '}
              <strong>{pendingActions.pendingOnboardingForms.length}</strong> forms in progress &bull;{' '}
              <strong>{pendingActions.documentsAwaitingVerification.length}</strong> ready for verification
            </span>
          </div>
        </div>
      </div>

      {/* Executive Summary Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-navy-900">Monthly Recruitment Overview</h3>
            <Link to="/hr/ta-dashboard" className="text-xs font-semibold text-blue-600 hover:underline">
              Full TA Analytics →
            </Link>
          </div>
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
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-navy-900">Department-wise Hiring Summary</h3>
            <Link to="/hr/reports" className="text-xs font-semibold text-blue-600 hover:underline">
              Export Reports →
            </Link>
          </div>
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
      </div>
    </div>
  );
}
