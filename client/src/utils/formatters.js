export const PIPELINE_STAGES = [
  'New Application',
  'Screening',
  'Shortlisted',
  'Interview Scheduled',
  'Technical Interview',
  'HR Interview',
  'Management Interview',
  'Selected',
  'Rejected',
  'Offer Letter Generated',
  'Offer Accepted',
  'Joining Pending',
  'Joined',
  'Onboarding Completed',
];

export const CANDIDATE_SOURCES = ['Agency', 'Employee Referral', 'Direct Walk-in'];

export const INTERVIEW_ROUNDS = [
  'Screening Call',
  'Technical Interview',
  'Technical Interview - Round 2',
  'HR Interview',
  'Management Interview',
  'Final Round',
];

export const INTERVIEW_MODES = ['In-Person', 'Video Call', 'Phone'];

export const INTERVIEW_RESULTS = ['Pending', 'Selected', 'Rejected', 'On Hold', 'Next Round'];

export const REMINDER_ACTIONS = [
  'Confirm Joining',
  'Joining Not Confirmed',
  'Candidate Requested Postponement',
  'Candidate Not Joining',
  'Reschedule Joining Date',
];

export const STAGE_COLORS = {
  'New Application': 'bg-slate-100 text-slate-700 border-slate-200',
  Screening: 'bg-sky-50 text-sky-700 border-sky-200',
  Shortlisted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Interview Scheduled': 'bg-blue-50 text-blue-700 border-blue-200',
  'Technical Interview': 'bg-violet-50 text-violet-700 border-violet-200',
  'HR Interview': 'bg-purple-50 text-purple-700 border-purple-200',
  'Management Interview': 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
  Selected: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  'Offer Letter Generated': 'bg-cyan-50 text-cyan-800 border-cyan-200',
  'Offer Accepted': 'bg-teal-50 text-teal-800 border-teal-200',
  'Joining Pending': 'bg-amber-50 text-amber-800 border-amber-200',
  Joined: 'bg-green-50 text-green-800 border-green-200',
  'Onboarding Completed': 'bg-navy-800 text-white border-navy-900',
};

export const SOURCE_COLORS = {
  Agency: 'bg-blue-50 text-blue-700 border-blue-200',
  'Employee Referral': 'bg-teal-50 text-teal-700 border-teal-200',
  'Direct Walk-in': 'bg-slate-100 text-slate-700 border-slate-200',
};

export function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatINR(val) {
  const n = Number(val || 0);
  if (!Number.isFinite(n)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);
}

export function toInputDate(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function extractErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.message || err?.message || fallback;
}
