import { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import api from '../../services/api';
import ReportsPage from '../hr/ReportsPage';
import { StageBadge, StatusBadge } from '../../components/UI';
import { formatDate } from '../../utils/formatters';

export default function AgencyReportsPage() {
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    api
      .get('/agencies/me')
      .then((res) => setProfile(res.data.data))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-8">
      <ReportsPage />

      {/* Placement History Section */}
      {profile && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-teal-600" />
              <div>
                <h3 className="text-sm font-bold text-navy-900">Placement History ({profile.placements?.length || 0})</h3>
                <p className="text-xs text-slate-500">Commercial Terms: {profile.agency?.commissionTerms}</p>
              </div>
            </div>
          </div>
          {profile.placements?.length === 0 ? (
            <p className="p-8 text-center text-xs text-slate-400">No selected or joined placements yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Candidate ID</th>
                    <th className="py-3 px-4">Candidate Name</th>
                    <th className="py-3 px-4">Role & Department</th>
                    <th className="py-3 px-4">Stage</th>
                    <th className="py-3 px-4">Expected / Actual Joining</th>
                    <th className="py-3 px-4">Joining Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {profile.placements.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs font-bold text-teal-700">{p.candidateId}</td>
                      <td className="py-3 px-4 font-bold text-navy-900">{p.name}</td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-800">{p.applyingPosition}</p>
                        <p className="text-xs text-slate-500">{p.department}</p>
                      </td>
                      <td className="py-3 px-4">
                        <StageBadge stage={p.currentStage} />
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {formatDate(p.actualJoinedAt || p.joiningDate)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={p.joiningStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
