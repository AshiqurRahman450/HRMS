import { useEffect, useState } from 'react';
import { Mail, ShieldCheck, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import { EmptyState, LoadingSpinner, PageHeader, Pagination, StatusBadge } from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDateTime } from '../../utils/formatters';

export default function LogsPage() {
  const toast = useToast();
  const [tab, setTab] = useState('emails');
  const [emailLogs, setEmailLogs] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [retryingId, setRetryingId] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      if (tab === 'emails') {
        const res = await api.get(`/settings/email-logs?page=${page}&limit=20`);
        setEmailLogs(res.data.data || []);
        setPagination(res.data.pagination);
      } else {
        const res = await api.get(`/settings/audit-logs?page=${page}&limit=25`);
        setAuditLogs(res.data.data || []);
        setPagination(res.data.pagination);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [tab, page]);

  const handleRetry = async (id) => {
    setRetryingId(id);
    try {
      const res = await api.post(`/settings/email-logs/${id}/retry`);
      toast.success(res.data.message);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setRetryingId('');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Email Delivery & Security Audit Logs"
        subtitle="Inspect automated email delivery statuses, retry temporary failures, and trace every HR & portal action"
      />

      <div className="flex gap-2">
        <button
          onClick={() => {
            setTab('emails');
            setPage(1);
          }}
          className={`px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-2 border ${
            tab === 'emails' ? 'bg-navy-800 text-white border-navy-800' : 'bg-white text-slate-600 border-slate-200'
          }`}
        >
          <Mail className="w-4 h-4" /> Email Delivery Logs
        </button>
        <button
          onClick={() => {
            setTab('audit');
            setPage(1);
          }}
          className={`px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-2 border ${
            tab === 'audit' ? 'bg-navy-800 text-white border-navy-800' : 'bg-white text-slate-600 border-slate-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4" /> Security Audit Logs
        </button>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : tab === 'emails' ? (
          emailLogs.length === 0 ? (
            <EmptyState title="No email logs recorded yet" />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Recipient & Subject</th>
                      <th className="py-3 px-4">Template</th>
                      <th className="py-3 px-4">Status & Attempts</th>
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {emailLogs.map((log) => (
                      <tr key={log._id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-navy-900">{log.subject}</p>
                          <p className="text-xs text-slate-500">To: {log.to}</p>
                          {log.lastError && <p className="text-[11px] text-rose-600 mt-0.5">{log.lastError}</p>}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-600">{log.templateKey}</td>
                        <td className="py-3 px-4">
                          <StatusBadge status={log.status} />
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Attempts: {log.attempts}/{log.maxAttempts}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500">{formatDateTime(log.sentAt || log.createdAt)}</td>
                        <td className="py-3 px-4 text-right">
                          {log.status === 'Failed' && (
                            <button
                              disabled={retryingId === log._id}
                              onClick={() => handleRetry(log._id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                            >
                              <RefreshCw className="w-3.5 h-3.5" /> Retry
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination pagination={pagination} onPageChange={(p) => setPage(p)} />
            </>
          )
        ) : auditLogs.length === 0 ? (
          <EmptyState title="No audit logs yet" />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Actor & Role</th>
                    <th className="py-3 px-4">Resource</th>
                    <th className="py-3 px-4">Details</th>
                    <th className="py-3 px-4">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((a) => (
                    <tr key={a._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs font-bold text-navy-900">{a.action}</td>
                      <td className="py-3 px-4 text-xs">
                        <p className="font-semibold text-slate-800">{a.userName}</p>
                        <p className="text-slate-400 uppercase">{a.userRole} &bull; {a.ipAddress}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">{a.resourceType}</td>
                      <td className="py-3 px-4 text-[11px] text-slate-500 max-w-xs truncate font-mono">
                        {JSON.stringify(a.details || {})}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTime(a.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={(p) => setPage(p)} />
          </>
        )}
      </div>
    </div>
  );
}
