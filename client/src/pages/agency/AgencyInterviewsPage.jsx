import { useEffect, useState } from 'react';
import { CalendarClock, Star } from 'lucide-react';
import api from '../../services/api';
import { EmptyState, LoadingSpinner, PageHeader, StatusBadge } from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate } from '../../utils/formatters';

export default function AgencyInterviewsPage() {
  const toast = useToast();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/interviews?limit=50')
      .then((res) => setInterviews(res.data.data || []))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Interview Schedules & Shared Feedback"
        subtitle="Monitor interview rounds and evaluation feedback shared by Alpha Elevators HR for your candidates"
      />

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : interviews.length === 0 ? (
          <EmptyState
            title="No interviews scheduled yet"
            description="When HR schedules an interview for your submitted candidates, it will appear here automatically."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Candidate</th>
                  <th className="py-3.5 px-4">Round & Schedule</th>
                  <th className="py-3.5 px-4">Mode & Location</th>
                  <th className="py-3.5 px-4">HR Shared Feedback</th>
                  <th className="py-3.5 px-4">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {interviews.map((iv) => (
                  <tr key={iv._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-navy-900">{iv.candidateName}</p>
                      <p className="text-xs text-slate-500">
                        <span className="font-mono font-semibold text-teal-700">{iv.candidateId}</span> &bull; {iv.position}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5 text-blue-600" /> {iv.round}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatDate(iv.interviewDate)} &bull; {iv.interviewTime}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <p className="font-semibold">{iv.mode}</p>
                      <p className="text-slate-400 truncate max-w-[200px]">{iv.locationOrLink}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                      {iv.overallRating > 0 && (
                        <span className="inline-flex items-center gap-1 font-bold text-amber-600 mb-1">
                          <Star className="w-3.5 h-3.5 fill-amber-400" /> {iv.overallRating}/5 Overall
                        </span>
                      )}
                      <p>{iv.remarks || 'Pending evaluation'}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={iv.result} />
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
