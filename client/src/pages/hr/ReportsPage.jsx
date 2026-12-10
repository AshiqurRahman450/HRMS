import { useEffect, useState } from 'react';
import { Download, Filter, Users, Award, UserCheck, XCircle } from 'lucide-react';
import api, { API_BASE_URL } from '../../services/api';
import {
  EmptyState,
  LoadingSpinner,
  PageHeader,
  SourceBadge,
  StageBadge,
  StatCard,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { CANDIDATE_SOURCES, extractErrorMessage, formatDate } from '../../utils/formatters';

export default function ReportsPage() {
  const { user, branding } = useAuth();
  const toast = useToast();

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ startDate: '', endDate: '', source: 'all', department: 'all' });

  const buildQuery = (extra = {}) => {
    const p = new URLSearchParams({
      ...(filters.startDate ? { startDate: filters.startDate } : {}),
      ...(filters.endDate ? { endDate: filters.endDate } : {}),
      ...(filters.source !== 'all' ? { source: filters.source } : {}),
      ...(filters.department !== 'all' ? { department: filters.department } : {}),
      ...extra,
    });
    return p.toString();
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/dashboards/reports?${buildQuery()}`);
      setRows(res.data.data || []);
      setSummary(res.data.summary);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const exportCsv = () => {
    const token = localStorage.getItem('ae_hrms_token') || '';
    const qs = buildQuery({ format: 'csv', token });
    window.open(`${API_BASE_URL}/dashboards/reports?${qs}`, '_blank');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={user?.role === 'agency' ? 'Agency Recruitment Reports & Placements' : 'Recruitment Analytics & Reports'}
        subtitle="Filter hiring records by date range, source, and department with one-click CSV export"
        actions={
          <button onClick={exportCsv} className="btn-primary">
            <Download className="w-4 h-4" /> Export CSV Report
          </button>
        }
      />

      {/* Filter Card */}
      <div className="card p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <div>
            <label className="label-text">From Date</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">To Date</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="input-field"
            />
          </div>
          {user?.role === 'hr' && (
            <div>
              <label className="label-text">Source</label>
              <select
                value={filters.source}
                onChange={(e) => setFilters({ ...filters, source: e.target.value })}
                className="input-field"
              >
                <option value="all">All Sources</option>
                {CANDIDATE_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="label-text">Department</label>
            <select
              value={filters.department}
              onChange={(e) => setFilters({ ...filters, department: e.target.value })}
              className="input-field"
            >
              <option value="all">All Departments</option>
              {(branding?.departments || []).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button type="submit" className="btn-primary w-full">
              <Filter className="w-4 h-4" /> Apply Filters
            </button>
          </div>
        </form>
      </div>

      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard label="Total Candidates" value={summary.total} icon={Users} accent="navy" />
          <StatCard label="Selected / Offered" value={summary.selected} icon={Award} accent="blue" />
          <StatCard label="Joined / Onboarded" value={summary.joined} icon={UserCheck} accent="emerald" />
          <StatCard label="Rejected / Declined" value={summary.rejected} icon={XCircle} accent="rose" />
        </div>
      )}

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : rows.length === 0 ? (
          <EmptyState title="No matching records for the chosen filters" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Candidate ID</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Position & Dept</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Applied</th>
                  <th className="py-3 px-4">Employee ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs font-bold text-teal-700">{r.candidateId || '—'}</td>
                    <td className="py-3 px-4 font-semibold text-navy-900">{r.name}</td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-800">{r.applyingPosition}</p>
                      <p className="text-xs text-slate-500">{r.department}</p>
                    </td>
                    <td className="py-3 px-4">
                      <SourceBadge source={r.source} />
                    </td>
                    <td className="py-3 px-4">
                      <StageBadge stage={r.currentStage} />
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{formatDate(r.applicationDate)}</td>
                    <td className="py-3 px-4 font-mono text-xs font-bold text-navy-900">
                      {r.convertedEmployeeId || '—'}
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
