import { useEffect, useState } from 'react';
import { BookOpen, Search, Calendar, Eye, Heart, Sparkles } from 'lucide-react';
import api from '../../services/api';
import { EmptyState, LoadingSpinner, PageHeader } from '../../components/UI';
import MagazineRenderer, { MAGAZINE_THEMES } from '../../components/MagazineRenderer';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate } from '../../utils/formatters';

export default function EmployeeMagazinePage() {
  const toast = useToast();

  const [issues, setIssues] = useState([]);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingIssue, setLoadingIssue] = useState(false);
  const [search, setSearch] = useState('');
  const [reactingType, setReactingType] = useState('');

  const openIssueById = async (id) => {
    setLoadingIssue(true);
    try {
      const res = await api.get(`/magazines/${id}`);
      const full = res.data.data;
      setSelectedIssue(full);
      setIssues((prev) => prev.map((it) => (it._id === full._id ? full : it)));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoadingIssue(false);
    }
  };

  const loadIssues = async () => {
    setLoading(true);
    try {
      const res = await api.get('/magazines');
      const list = res.data.data || [];
      setIssues(list);
      if (list.length > 0) {
        await openIssueById(list[0]._id);
      } else {
        setSelectedIssue(null);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIssues();
  }, []);

  const handleReact = async (issueId, type) => {
    setReactingType(type);
    try {
      const res = await api.post(`/magazines/${issueId}/react`, { type });
      const updated = res.data.data;
      setSelectedIssue(updated);
      setIssues((prev) => prev.map((it) => (it._id === updated._id ? updated : it)));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setReactingType('');
    }
  };

  const filteredArchive = issues.filter((it) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      it.headline?.toLowerCase().includes(q) ||
      it.subheadline?.toLowerCase().includes(q) ||
      it.editionLabel?.toLowerCase().includes(q) ||
      it.issueCode?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 max-w-6xl">
      <PageHeader
        title="Alpha Pulse — Company Magazine"
        subtitle="Executive highlights, key decisions, team wins, and milestones from Alpha Elevators Management Meetings"
      />

      {loading ? (
        <LoadingSpinner label="Opening the latest Alpha Pulse magazine..." />
      ) : issues.length === 0 ? (
        <div className="card p-8">
          <EmptyState
            icon={BookOpen}
            title="No magazine editions published yet"
            description="Once HR publishes highlights from a Management Meeting, every new Alpha Pulse Magazine issue will appear right here for all employees."
          />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Edition Selector Shelf (when multiple issues exist) */}
          {issues.length > 1 && (
            <div className="card p-4 space-y-3 print:hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  Published Editions ({issues.length})
                </p>
                <div className="relative sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search editions..."
                    className="input-field pl-8 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredArchive.map((issue) => {
                  const active = selectedIssue?._id === issue._id;
                  const tMeta = MAGAZINE_THEMES.find((t) => t.id === issue.theme) || MAGAZINE_THEMES[0];
                  return (
                    <button
                      key={issue._id}
                      type="button"
                      onClick={() => openIssueById(issue._id)}
                      className={`text-left rounded-xl border overflow-hidden transition-all ${
                        active
                          ? 'border-blue-600 ring-2 ring-blue-500/20 shadow-sm'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className={`px-3.5 py-2 text-white bg-gradient-to-r ${tMeta.swatch} flex items-center justify-between`}>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider">
                          ISSUE #{String(issue.issueNumber).padStart(2, '0')}
                        </span>
                        <span className="text-[10px] opacity-85">{issue.editionLabel}</span>
                      </div>
                      <div className="p-3 bg-white">
                        <p className="text-xs font-bold text-navy-900 line-clamp-1">{issue.headline}</p>
                        <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> {formatDate(issue.publishedAt || issue.meetingDate)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Eye className="w-3 h-3" /> {issue.uniqueReads || 0}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Heart className="w-3 h-3 text-rose-400" /> {issue.reactionCounts?.total || 0}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Active Full Magazine Reader */}
          {loadingIssue ? (
            <LoadingSpinner label="Loading magazine issue..." />
          ) : (
            selectedIssue && (
              <MagazineRenderer
                magazine={selectedIssue}
                isPreview={false}
                onReact={handleReact}
                reactingType={reactingType}
              />
            )
          )}
        </div>
      )}
    </div>
  );
}
