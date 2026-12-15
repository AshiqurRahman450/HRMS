import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  UserCheck,
  ClipboardList,
  AlertCircle,
  BadgeCheck,
  Briefcase,
  BellRing,
  ArrowRight,
  ClipboardCheck,
  FileCheck2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import api from '../../services/api';
import { LoadingSpinner, PageHeader, StatCard, StatusBadge } from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate } from '../../utils/formatters';

const STATUS_PIE_COLORS = ['#0F2942', '#2563EB', '#00B4BD', '#10B981', '#F59E0B', '#EF4444'];
const DOC_BAR_COLORS = {
  Verified: '#10B981',
  Pending: '#F59E0B',
  Rejected: '#EF4444',
  'Not Uploaded': '#94A3B8',
};

export default function OnboardingDashboardPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboards/onboarding')
      .then((res) => setData(res.data.data))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading Onboarding Dashboard analytics..." />;
  if (!data) return null;

  const { stats, pendingActions, charts, recentOnboardings } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Onboarding Dashboard"
        subtitle="Joining verification reminders, digital onboarding progress, document audits, and Candidate → Employee ID conversions"
        actions={
          <>
            <Link to="/hr/joining-reminders" className="btn-secondary">
              <BellRing className="w-4 h-4" /> Joining Reminders
            </Link>
            <Link to="/hr/onboarding" className="btn-primary">
              <ClipboardCheck className="w-4 h-4" /> Manage Onboarding
            </Link>
          </>
        }
      />

      {/* Onboarding & Joining KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard label="Offers Accepted" value={stats.offersAccepted} icon={FileCheck2} accent="blue" onClick={() => navigate('/hr/offers?status=Accepted')} />
        <StatCard label="Joining Pending" value={stats.joiningPending} icon={Clock} accent="amber" onClick={() => navigate('/hr/candidates?stage=Joining+Pending')} />
        <StatCard label="Employees Joined" value={stats.employeesJoined} icon={UserCheck} accent="emerald" onClick={() => navigate('/hr/candidates?stage=Joined')} />
        <StatCard label="Onboarding Pending" value={stats.onboardingPending} icon={ClipboardList} accent="amber" onClick={() => navigate('/hr/onboarding')} />
        <StatCard label="Onboarding Completed" value={stats.onboardingCompleted} icon={BadgeCheck} accent="teal" onClick={() => navigate('/hr/employees')} />
        <StatCard label="Total Employees" value={stats.totalEmployees} icon={Briefcase} accent="navy" onClick={() => navigate('/hr/employees')} />
      </div>

      {/* Onboarding & Joining Pending Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* 1. Two-Day Joining Reminders */}
        <div className="card p-5 flex flex-col border-amber-200/80">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
              <BellRing className="w-4 h-4 text-amber-600" /> 2-Day Joining Reminders
            </h3>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800">
              {pendingActions.joiningReminders.length}
            </span>
          </div>
          <div className="space-y-2.5 flex-1">
            {pendingActions.joiningReminders.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No pending joining verifications.</p>
            ) : (
              pendingActions.joiningReminders.map((r) => (
                <div key={r._id} className="p-2.5 rounded-lg border border-amber-200/70 bg-amber-50/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-navy-900 truncate">
                      {r.candidateName} ({r.candidateId})
                    </span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="text-[11px] text-amber-900 mt-0.5">
                    Joining Date: <strong>{formatDate(r.joiningDate)}</strong>
                  </p>
                </div>
              ))
            )}
          </div>
          <Link to="/hr/joining-reminders" className="mt-3 text-xs font-semibold text-amber-700 hover:underline inline-flex items-center gap-1">
            Verify joining status <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 2. Pending Onboarding Forms */}
        <div className="card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-indigo-600" /> Pending Onboarding Forms
            </h3>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
              {pendingActions.pendingOnboardingForms.length}
            </span>
          </div>
          <div className="space-y-2.5 flex-1">
            {pendingActions.pendingOnboardingForms.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">All sent onboarding forms are submitted.</p>
            ) : (
              pendingActions.pendingOnboardingForms.map((ob) => (
                <div key={ob._id} className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-navy-900">{ob.personalInfo?.fullName || ob.candidateId}</span>
                    <span className="text-xs font-bold text-blue-600">{ob.progressPercentage}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full mt-1.5 overflow-hidden">
                    <div className="h-full bg-blue-600" style={{ width: `${ob.progressPercentage}%` }} />
                  </div>
                </div>
              ))
            )}
          </div>
          <Link to="/hr/onboarding" className="mt-3 text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1">
            Track onboarding forms <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 3. Documents Awaiting Verification */}
        <div className="card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-emerald-600" /> Documents Awaiting Verification
            </h3>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
              {pendingActions.documentsAwaitingVerification.length}
            </span>
          </div>
          <div className="space-y-2.5 flex-1">
            {pendingActions.documentsAwaitingVerification.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No pending document verifications.</p>
            ) : (
              pendingActions.documentsAwaitingVerification.map((ob) => (
                <div key={ob._id} className="p-2.5 rounded-lg border border-emerald-200/70 bg-emerald-50/30">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-navy-900">{ob.fullName || ob.candidateId}</span>
                    <span className="text-[11px] font-bold text-emerald-700">{ob.pendingDocCount} pending doc(s)</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">Submitted {formatDate(ob.submittedAt)}</p>
                </div>
              ))
            )}
          </div>
          <Link to="/hr/onboarding" className="mt-3 text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1">
            Verify & generate Employee ID <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* 4 Dedicated Onboarding & Workforce Graphs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Graph 1: Joining to Onboarding Funnel */}
        <div className="card p-5">
          <h3 className="text-sm font-bold text-navy-900 mb-4">Joining & Onboarding Conversion Funnel</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.joiningToOnboardingFunnel}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="step" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Candidates" fill="#0F2942" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Graph 2: Onboarding Status Distribution */}
        <div className="card p-5">
          <h3 className="text-sm font-bold text-navy-900 mb-4">Onboarding Status Distribution</h3>
          <div className="h-64">
            {charts.onboardingStatusDistribution.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Initiate onboarding for joined candidates to populate status distribution.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.onboardingStatusDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={86}
                    paddingAngle={4}
                    label={({ name, value }) => `${name} (${value})`}
                  >
                    {charts.onboardingStatusDistribution.map((entry, idx) => (
                      <Cell key={entry.name} fill={STATUS_PIE_COLORS[idx % STATUS_PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Graph 3: Document Verification Breakdown */}
        <div className="card p-5">
          <h3 className="text-sm font-bold text-navy-900 mb-4">Document Verification Status</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.documentVerificationStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Documents" radius={[5, 5, 0, 0]}>
                  {charts.documentVerificationStats.map((entry) => (
                    <Cell key={entry.status} fill={DOC_BAR_COLORS[entry.status] || '#0F2942'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Graph 4: Active Employees by Department */}
        <div className="card p-5">
          <h3 className="text-sm font-bold text-navy-900 mb-4">Active Employees by Department</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.departmentEmployees} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="department" width={140} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="employees" name="Active Employees" fill="#00B4BD" radius={[0, 5, 5, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Live Onboarding Progress & Conversion Table */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-navy-900">Recent Onboarding & Employee ID Conversions</h3>
            <p className="text-xs text-slate-500">Live progress across initiated digital onboarding links</p>
          </div>
          <Link to="/hr/onboarding" className="text-xs font-semibold text-blue-600 hover:underline">
            Open Full Verification Queue
          </Link>
        </div>
        {recentOnboardings.length === 0 ? (
          <p className="py-10 text-center text-xs text-slate-400">
            No onboarding links initiated yet. Initiate onboarding from the Onboarding & Verify page once a candidate joins.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Candidate & IDs</th>
                  <th className="py-3 px-4">Role & Department</th>
                  <th className="py-3 px-4">Date of Joining</th>
                  <th className="py-3 px-4">Completion</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOnboardings.map((ob) => (
                  <tr key={ob._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-bold text-navy-900">{ob.personalInfo?.fullName || ob.candidateId}</p>
                      <div className="flex flex-wrap gap-1.5 mt-0.5 text-[11px]">
                        <span className="font-mono font-semibold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded">
                          {ob.candidateId}
                        </span>
                        {ob.employeeIdGenerated && (
                          <span className="font-mono font-bold text-white bg-navy-800 px-1.5 py-0.5 rounded">
                            → {ob.employeeIdGenerated}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-800">{ob.employmentInfo?.designation || '—'}</p>
                      <p className="text-xs text-slate-500">{ob.employmentInfo?.department || '—'}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{formatDate(ob.employmentInfo?.dateOfJoining)}</td>
                    <td className="py-3 px-4 min-w-[140px]">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-navy-800 to-tealbrand-500"
                            style={{ width: `${ob.progressPercentage || 0}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-navy-900 w-9 text-right">{ob.progressPercentage || 0}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={ob.status} />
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
