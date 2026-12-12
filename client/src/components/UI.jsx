import { X, Loader2, Inbox } from 'lucide-react';
import logoLightFallback from '../assets/alpha-logo-light.png';
import logoDarkFallback from '../assets/alpha-logo-dark.png';
import { resolveFileUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { SOURCE_COLORS, STAGE_COLORS } from '../utils/formatters';

export function BrandLogo({ variant = 'light', className = 'h-9 w-auto' }) {
  const { branding } = useAuth();
  const customUrl = variant === 'light' ? branding?.logoLightUrl : branding?.logoDarkUrl;
  const fallback = variant === 'light' ? logoLightFallback : logoDarkFallback;
  const src = customUrl ? resolveFileUrl(customUrl) : fallback;

  return (
    <img
      src={src}
      alt={branding?.companyName || 'ALPHA ELEVATORS'}
      className={`object-contain ${className}`}
      onError={(e) => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = fallback;
      }}
    />
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, accent = 'navy', subtext, onClick }) {
  const accents = {
    navy: 'bg-navy-50 text-navy-800',
    blue: 'bg-blue-50 text-blue-600',
    teal: 'bg-teal-50 text-teal-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    violet: 'bg-violet-50 text-violet-600',
    rose: 'bg-rose-50 text-rose-600',
  };

  return (
    <div
      onClick={onClick}
      className={`card p-4 transition-all ${onClick ? 'cursor-pointer hover:border-blue-300 hover:shadow-md' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
          <p className="text-2xl font-bold text-navy-900 mt-1.5">{value ?? 0}</p>
          {subtext && <p className="text-xs text-slate-500 mt-1">{subtext}</p>}
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl shrink-0 ${accents[accent] || accents.navy}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
}

export function StageBadge({ stage }) {
  const cls = STAGE_COLORS[stage] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${cls}`}>
      {stage || '—'}
    </span>
  );
}

export function SourceBadge({ source }) {
  const cls = SOURCE_COLORS[source] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap ${cls}`}>
      {source || '—'}
    </span>
  );
}

export function StatusBadge({ status }) {
  const map = {
    Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Joined: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Sent: 'bg-blue-50 text-blue-700 border-blue-200',
    Approved: 'bg-teal-50 text-teal-700 border-teal-200',
    Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Simulated: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    Submitted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    'Under Verification': 'bg-violet-50 text-violet-700 border-violet-200',
    'In Progress': 'bg-sky-50 text-sky-700 border-sky-200',
    'Link Sent': 'bg-blue-50 text-blue-700 border-blue-200',
    Scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
    Pending: 'bg-amber-50 text-amber-800 border-amber-200',
    'Pending Approval': 'bg-amber-50 text-amber-800 border-amber-200',
    Postponed: 'bg-amber-50 text-amber-800 border-amber-200',
    'Not Confirmed': 'bg-rose-50 text-rose-700 border-rose-200',
    'Changes Requested': 'bg-orange-50 text-orange-700 border-orange-200',
    Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    Failed: 'bg-rose-50 text-rose-700 border-rose-200',
    Declined: 'bg-rose-50 text-rose-700 border-rose-200',
    'Not Joining': 'bg-rose-50 text-rose-700 border-rose-200',
    Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
    'Under HR Review': 'bg-sky-50 text-sky-700 border-sky-200',
    'HR Responded': 'bg-blue-50 text-blue-700 border-blue-200',
    'Shared with Management': 'bg-violet-50 text-violet-700 border-violet-200',
    'Approved / Implemented': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Not Selected': 'bg-slate-100 text-slate-600 border-slate-200',
    'Pending Management Review': 'bg-amber-50 text-amber-800 border-amber-200',
    'Shortlisted by Management': 'bg-indigo-50 text-indigo-700 border-indigo-200',
    'Approved for Implementation': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Deferred: 'bg-slate-100 text-slate-600 border-slate-200',
    Published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Draft: 'bg-amber-50 text-amber-800 border-amber-200',
  };
  const cls = map[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${cls}`}>
      {status || '—'}
    </span>
  );
}

export function Modal({ open, onClose, title, subtitle, maxWidth = 'max-w-2xl', children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-sm overflow-y-auto">
      <div
        className={`relative w-full ${maxWidth} bg-white rounded-2xl shadow-elevated border border-slate-200 my-8 overflow-hidden`}
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div>
            <h3 className="text-lg font-bold text-navy-900">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-6 py-5 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function LoadingSpinner({ label = 'Loading records...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-500">
      <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-3" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function EmptyState({ title = 'No records found', description = 'Try adjusting your filters or create a new record.', action }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center bg-white rounded-xl border border-dashed border-slate-300">
      <div className="p-3 rounded-full bg-slate-100 text-slate-400 mb-3">
        <Inbox className="w-7 h-7" />
      </div>
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      <p className="text-xs text-slate-500 mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages, total } = pagination;
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50/60 text-xs text-slate-600">
      <span>
        Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} total records)
      </span>
      <div className="flex items-center gap-2">
        <button
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="px-3 py-1.5 rounded-md border border-slate-300 bg-white font-medium hover:bg-slate-50 disabled:opacity-40"
        >
          Previous
        </button>
        <button
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="px-3 py-1.5 rounded-md border border-slate-300 bg-white font-medium hover:bg-slate-50 disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}
