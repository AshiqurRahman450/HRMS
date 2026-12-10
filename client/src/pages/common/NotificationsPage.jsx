import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import api from '../../services/api';
import { EmptyState, LoadingSpinner, PageHeader } from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDateTime } from '../../utils/formatters';

export default function NotificationsPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/notifications?limit=50${filter === 'unread' ? '&unreadOnly=true' : ''}`);
      setItems(res.data.data || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filter]);

  const markRead = async (n) => {
    try {
      if (!n.isRead) {
        await api.patch(`/notifications/${n._id}/read`);
        load();
      }
      if (n.actionUrl) navigate(n.actionUrl);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const markAll = async () => {
    try {
      await api.patch('/notifications/read-all');
      toast.success('All notifications marked as read.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Notifications Center"
        subtitle={`${unreadCount} unread notification(s) across your portal activity`}
        actions={
          <>
            <div className="flex rounded-lg border border-slate-200 bg-white p-1">
              <button
                onClick={() => setFilter('all')}
                className={`px-3 py-1 text-xs font-semibold rounded-md ${
                  filter === 'all' ? 'bg-navy-800 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilter('unread')}
                className={`px-3 py-1 text-xs font-semibold rounded-md ${
                  filter === 'unread' ? 'bg-navy-800 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>
            {unreadCount > 0 && (
              <button onClick={markAll} className="btn-secondary text-xs py-2">
                <CheckCheck className="w-4 h-4" /> Mark All Read
              </button>
            )}
          </>
        }
      />

      {loading ? (
        <LoadingSpinner />
      ) : items.length === 0 ? (
        <EmptyState title="You're all caught up!" description="No notifications matching the selected filter." />
      ) : (
        <div className="card divide-y divide-slate-100 overflow-hidden">
          {items.map((n) => (
            <div
              key={n._id}
              onClick={() => markRead(n)}
              className={`p-4 sm:p-5 flex items-start gap-4 cursor-pointer hover:bg-slate-50 transition-colors ${
                !n.isRead ? 'bg-blue-50/40' : 'bg-white'
              }`}
            >
              <div
                className={`p-2.5 rounded-xl shrink-0 ${
                  !n.isRead ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'
                }`}
              >
                <Bell className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-sm font-bold ${!n.isRead ? 'text-navy-900' : 'text-slate-700'}`}>
                    {n.title}
                  </p>
                  <span className="text-[11px] text-slate-400 shrink-0">{formatDateTime(n.createdAt)}</span>
                </div>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">{n.message}</p>
                {n.actionUrl && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 mt-2">
                    View details <ExternalLink className="w-3 h-3" />
                  </span>
                )}
              </div>
              {!n.isRead && <span className="w-2.5 h-2.5 rounded-full bg-blue-600 mt-2 shrink-0" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
