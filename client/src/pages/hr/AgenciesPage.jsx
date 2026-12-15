import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Plus,
  Edit3,
  ShieldAlert,
  ShieldCheck,
  Upload,
  FileText,
  Eye,
  EyeOff,
  ExternalLink,
  Download,
  KeyRound,
  Copy,
  Send,
  RefreshCw,
  Users,
  Search,
  MessageCircle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import api from '../../services/api';
import {
  EmptyState,
  LoadingSpinner,
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDateTime } from '../../utils/formatters';

export default function AgenciesPage() {
  const toast = useToast();
  const [agencies, setAgencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [editModal, setEditModal] = useState(null);
  const [saving, setSaving] = useState(false);

  const [termsFile, setTermsFile] = useState(null);
  const [editTermsFile, setEditTermsFile] = useState(null);

  // Terms PDF Preview Modal
  const [pdfPreviewAgency, setPdfPreviewAgency] = useState(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState('');
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState('');

  // Share Agency Login Modal
  const [shareModal, setShareModal] = useState(null);
  const [showPwd, setShowPwd] = useState(true);
  const [shareEmail, setShareEmail] = useState('');
  const [shareNote, setShareNote] = useState('');
  const [customNewPwd, setCustomNewPwd] = useState('');
  const [resettingPwd, setResettingPwd] = useState(false);
  const [sendingCreds, setSendingCreds] = useState(false);

  const [form, setForm] = useState({
    name: '',
    contactPerson: '',
    email: '',
    phone: '',
    city: 'Chennai',
    address: '',
    gstNumber: '',
    commissionTerms: '8.33% of Annual CTC payable post 90 days retention',
    password: '',
    allowSalaryDocumentView: false,
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/agencies');
      const list = res.data.data || [];
      setAgencies(list);
      if (shareModal) {
        const refreshed = list.find((a) => a._id === shareModal._id);
        if (refreshed) setShareModal(refreshed);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    return () => {
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    };
  }, [pdfBlobUrl]);

  const openTermsPreview = async (agency) => {
    setPdfPreviewAgency(agency);
    setPdfLoading(true);
    setPdfError('');
    if (pdfBlobUrl) {
      URL.revokeObjectURL(pdfBlobUrl);
      setPdfBlobUrl('');
    }
    try {
      const res = await api.get(`/agencies/${agency._id}/terms-pdf`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      setPdfBlobUrl(URL.createObjectURL(blob));
    } catch (err) {
      setPdfError(extractErrorMessage(err, 'Failed to load Terms & Conditions PDF.'));
    } finally {
      setPdfLoading(false);
    }
  };

  const closeTermsPreview = () => {
    if (pdfBlobUrl) {
      URL.revokeObjectURL(pdfBlobUrl);
      setPdfBlobUrl('');
    }
    setPdfPreviewAgency(null);
    setPdfError('');
  };

  const openShareModal = (agency) => {
    setShareModal(agency);
    setShowPwd(true);
    setShareEmail(agency.portalCredentials?.lastSharedTo || agency.email || '');
    setShareNote('');
    setCustomNewPwd('');
  };

  const getAgencyLoginUrl = () => 'https://hrms.alphaelevators.io/login/agency';

  const buildShareMessage = (agency) => {
    const loginEmail = agency.portalCredentials?.loginEmail || agency.email;
    const pwd = agency.portalCredentials?.shareablePassword || '(Reset password in HR Portal to view)';
    const total = agency.metrics?.submitted || 0;
    return [
      `Alpha Elevators — Recruitment Agency Portal Login`,
      `Agency: ${agency.name} (${agency.agencyCode})`,
      `Portal Login URL: ${getAgencyLoginUrl()}`,
      `Login Email: ${loginEmail}`,
      `Password: ${pwd}`,
      `Tracked Candidates: ${total} (strictly isolated to ${agency.name})`,
      shareNote.trim() ? `\nHR Note: ${shareNote.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  };

  const copyText = (text, label) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
  };

  const handleResetPassword = async (useCustom = false) => {
    if (!shareModal) return;
    if (useCustom && customNewPwd.trim().length < 6) {
      return toast.error('Custom password must be at least 6 characters.');
    }
    setResettingPwd(true);
    try {
      const res = await api.post(`/agencies/${shareModal._id}/reset-password`, {
        newPassword: useCustom ? customNewPwd.trim() : '',
      });
      toast.success(res.data.message);
      setCustomNewPwd('');
      setShowPwd(true);
      setShareModal((prev) =>
        prev
          ? {
              ...prev,
              portalCredentials: {
                ...(prev.portalCredentials || {}),
                ...res.data.data,
              },
            }
          : prev
      );
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setResettingPwd(false);
    }
  };

  const handleSendCredentialsEmail = async (e) => {
    e.preventDefault();
    if (!shareModal) return;
    setSendingCreds(true);
    try {
      const res = await api.post(`/agencies/${shareModal._id}/share-credentials`, {
        recipientEmail: shareEmail.trim(),
        customNote: shareNote.trim(),
        portalOrigin: 'https://hrms.alphaelevators.io',
      });
      toast.success(res.data.message);
      setShareModal((prev) =>
        prev
          ? {
              ...prev,
              portalCredentials: {
                ...(prev.portalCredentials || {}),
                ...res.data.data,
              },
            }
          : prev
      );
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSendingCreds(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v ?? '')));
      if (termsFile) fd.append('termsPdf', termsFile);

      const res = await api.post('/agencies', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(res.data.message);
      setAddOpen(false);
      setTermsFile(null);
      setForm({
        name: '',
        contactPerson: '',
        email: '',
        phone: '',
        city: 'Chennai',
        address: '',
        gstNumber: '',
        commissionTerms: '8.33% of Annual CTC payable post 90 days retention',
        password: '',
        allowSalaryDocumentView: false,
      });
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      const fields = [
        'name',
        'contactPerson',
        'phone',
        'address',
        'city',
        'gstNumber',
        'commissionTerms',
        'status',
        'allowSalaryDocumentView',
        'notes',
      ];
      fields.forEach((f) => {
        if (editModal[f] !== undefined && editModal[f] !== null) {
          fd.append(f, String(editModal[f]));
        }
      });
      if (editTermsFile) fd.append('termsPdf', editTermsFile);

      await api.put(`/agencies/${editModal._id}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Agency partner settings updated.');
      setEditModal(null);
      setEditTermsFile(null);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const filteredAgencies = agencies.filter((a) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      a.name?.toLowerCase().includes(q) ||
      a.agencyCode?.toLowerCase().includes(q) ||
      a.email?.toLowerCase().includes(q) ||
      a.contactPerson?.toLowerCase().includes(q) ||
      a.city?.toLowerCase().includes(q)
    );
  });

  const totalCandidates = agencies.reduce((acc, a) => acc + (a.metrics?.submitted || 0), 0);
  const totalInProgress = agencies.reduce((acc, a) => acc + (a.metrics?.inProgress || 0), 0);
  const totalJoined = agencies.reduce((acc, a) => acc + (a.metrics?.joined || 0), 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Recruitment Agencies"
        subtitle="Manage hiring partner agencies, view agency-specific candidate pipelines, and share dedicated agency portal logins"
        actions={
          <button
            onClick={() => {
              setTermsFile(null);
              setAddOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" /> Register Agency
          </button>
        }
      />

      {/* Top KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Registered Agencies" value={agencies.length} icon={Building2} accent="navy" />
        <StatCard label="Agency Candidates" value={totalCandidates} icon={Users} accent="blue" />
        <StatCard label="Active / In Progress" value={totalInProgress} icon={Clock} accent="teal" />
        <StatCard label="Joined via Agencies" value={totalJoined} icon={CheckCircle2} accent="emerald" />
      </div>

      {/* Search Bar */}
      <div className="card p-3.5">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search agency name, code, portal email..."
            className="input-field pl-10 py-2 text-sm"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : filteredAgencies.length === 0 ? (
        <EmptyState title="No recruitment agencies found" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredAgencies.map((a) => (
            <div key={a._id} className="card p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-navy-50 text-navy-800">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-navy-900">{a.name}</h3>
                      <p className="text-xs font-mono text-teal-700 font-semibold">
                        {a.agencyCode} {a.city ? `• ${a.city}` : ''}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <p>
                    <strong>Contact:</strong> {a.contactPerson}
                  </p>
                  <p>
                    <strong>Phone:</strong> {a.phone}
                  </p>
                  <p className="col-span-2 truncate">
                    <strong>Portal Login Email:</strong>{' '}
                    <span className="font-mono text-navy-900 font-semibold">
                      {a.portalCredentials?.loginEmail || a.email}
                    </span>
                  </p>
                  {a.gstNumber && (
                    <p>
                      <strong>GSTIN:</strong> {a.gstNumber}
                    </p>
                  )}
                  <p className="col-span-2 text-slate-500">
                    <strong>Terms:</strong> {a.commissionTerms}
                  </p>
                </div>

                {/* Signed Terms & Conditions PDF strip */}
                <div className="mt-3 p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText
                      className={`w-4 h-4 shrink-0 ${a.termsDocument?.url ? 'text-teal-700' : 'text-slate-400'}`}
                    />
                    <span className="truncate font-medium text-slate-700">
                      {a.termsDocument?.url
                        ? a.termsDocument.originalName || 'Terms & Conditions Agreement.pdf'
                        : 'No Terms & Conditions PDF uploaded'}
                    </span>
                  </div>
                  {a.termsDocument?.url && (
                    <button
                      type="button"
                      onClick={() => openTermsPreview(a)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-navy-800 hover:bg-navy-700 text-white font-semibold shrink-0 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" /> View Terms PDF
                    </button>
                  )}
                </div>

                {/* Live Placement Metrics */}
                <div className="mt-4 grid grid-cols-5 gap-1.5 text-center bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <div>
                    <p className="text-lg font-bold text-navy-900">{a.metrics?.submitted || 0}</p>
                    <p className="text-[10px] uppercase font-semibold text-slate-500">Total</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-sky-700">{a.metrics?.inProgress || 0}</p>
                    <p className="text-[10px] uppercase font-semibold text-slate-500">In Prog</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-blue-700">{a.metrics?.shortlisted || 0}</p>
                    <p className="text-[10px] uppercase font-semibold text-slate-500">Shortlist</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-emerald-700">{a.metrics?.joined || 0}</p>
                    <p className="text-[10px] uppercase font-semibold text-slate-500">Joined</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-rose-600">{a.metrics?.rejected || 0}</p>
                    <p className="text-[10px] uppercase font-semibold text-slate-500">Closed</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                    a.allowSalaryDocumentView ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {a.allowSalaryDocumentView ? (
                    <>
                      <ShieldAlert className="w-4 h-4" /> Salary Docs: Visible
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" /> Data Isolated & Protected
                    </>
                  )}
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    to={`/hr/candidates?source=Agency&agencyId=${a._id}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-navy-800"
                  >
                    <Users className="w-3.5 h-3.5 text-blue-600" /> Candidates ({a.metrics?.submitted || 0})
                  </Link>
                  <button
                    type="button"
                    onClick={() => openShareModal(a)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-xs transition-colors"
                  >
                    <KeyRound className="w-3.5 h-3.5" /> Share Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditTermsFile(null);
                      setEditModal({ ...a });
                    }}
                    className="btn-secondary text-xs py-1.5 px-2.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Configure
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Share Agency Portal Login Modal */}
      <Modal
        open={Boolean(shareModal)}
        onClose={() => setShareModal(null)}
        title={`Share Agency Portal Login — ${shareModal?.name || ''}`}
        subtitle={`${shareModal?.agencyCode || ''} • Strictly restricted to ${shareModal?.name || ''}'s ${
          shareModal?.metrics?.submitted || 0
        } candidate(s)`}
        maxWidth="max-w-xl"
      >
        {shareModal && (
          <div className="space-y-5">
            {/* Credentials Box */}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-navy-900">
                  Agency Portal Login Credentials
                </p>
                {shareModal.portalCredentials?.lastSharedAt && (
                  <span className="text-[11px] text-emerald-700 font-medium">
                    Last shared {formatDateTime(shareModal.portalCredentials.lastSharedAt)}
                  </span>
                )}
              </div>

              {/* Login URL */}
              <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Agency Portal URL</p>
                  <p className="text-xs font-mono font-semibold text-blue-700 truncate">{getAgencyLoginUrl()}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(getAgencyLoginUrl(), 'Agency Portal URL')}
                  className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600 shrink-0"
                  title="Copy URL"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>

              {/* Login Email */}
              <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Login Email</p>
                  <p className="text-xs font-mono font-bold text-navy-900 truncate">
                    {shareModal.portalCredentials?.loginEmail || shareModal.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyText(shareModal.portalCredentials?.loginEmail || shareModal.email, 'Login Email')
                  }
                  className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600 shrink-0"
                  title="Copy Email"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>

              {/* Portal Password */}
              <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Portal Password</p>
                  <p className="text-xs font-mono font-bold text-navy-900">
                    {shareModal.portalCredentials?.shareablePassword
                      ? showPwd
                        ? shareModal.portalCredentials.shareablePassword
                        : '••••••••••••'
                      : 'Not stored — click Generate / Reset below'}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {shareModal.portalCredentials?.shareablePassword && (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowPwd((v) => !v)}
                        className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600"
                        title={showPwd ? 'Hide password' : 'Show password'}
                      >
                        {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => copyText(shareModal.portalCredentials.shareablePassword, 'Password')}
                        className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600"
                        title="Copy Password"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Quick Copy & WhatsApp Buttons */}
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => copyText(buildShareMessage(shareModal), 'Complete Agency Login Invite')}
                  className="btn-primary text-xs flex-1 justify-center"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy Login Invite
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(buildShareMessage(shareModal))}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex-1 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> Share on WhatsApp
                </a>
              </div>
            </div>

            {/* Reset / Change Password Control */}
            <div className="rounded-xl border border-slate-200 p-4 space-y-2.5">
              <p className="text-xs font-bold text-navy-900">Change or Regenerate Agency Password</p>
              <div className="flex flex-wrap gap-2">
                <input
                  value={customNewPwd}
                  onChange={(e) => setCustomNewPwd(e.target.value)}
                  placeholder="Optional custom password (min 6 chars)..."
                  className="input-field flex-1 text-xs"
                />
                {customNewPwd.trim() ? (
                  <button
                    type="button"
                    disabled={resettingPwd}
                    onClick={() => handleResetPassword(true)}
                    className="btn-secondary text-xs shrink-0"
                  >
                    {resettingPwd ? 'Saving...' : 'Set Password'}
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={resettingPwd}
                  onClick={() => handleResetPassword(false)}
                  className="btn-secondary text-xs shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${resettingPwd ? 'animate-spin' : ''}`} /> Auto-Generate
                </button>
              </div>
            </div>

            {/* Direct Email Credentials to Agency */}
            <form onSubmit={handleSendCredentialsEmail} className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
              <p className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5 text-blue-600" /> Email Login Credentials Directly to Agency
              </p>
              <div>
                <label className="label-text">Recipient Email Address *</label>
                <input
                  type="email"
                  required
                  value={shareEmail}
                  onChange={(e) => setShareEmail(e.target.value)}
                  placeholder="Enter agency coordinator's email..."
                  className="input-field bg-white text-xs"
                />
              </div>
              <div>
                <label className="label-text">Optional Message from HR</label>
                <input
                  value={shareNote}
                  onChange={(e) => setShareNote(e.target.value)}
                  placeholder="e.g., Please log in to check live stages & feedback for your candidates."
                  className="input-field bg-white text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setShareModal(null)} className="btn-secondary text-xs">
                  Close
                </button>
                <button type="submit" disabled={sendingCreds} className="btn-primary text-xs">
                  <Send className="w-3.5 h-3.5" /> {sendingCreds ? 'Sending Email...' : 'Send Login via Email'}
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>

      {/* Register Agency Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Register Recruitment Agency"
        subtitle="Creates an agency profile, stores the signed Terms & Conditions PDF, and sets Agency Portal credentials"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Agency Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Primary Contact Person *</label>
              <input
                required
                value={form.contactPerson}
                onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Agency Login Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Portal Password *</label>
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Phone Number *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">GST Number</label>
              <input
                value={form.gstNumber}
                onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">Commission / Commercial Terms</label>
              <input
                value={form.commissionTerms}
                onChange={(e) => setForm({ ...form, commissionTerms: e.target.value })}
                className="input-field"
              />
            </div>

            {/* Terms & Conditions PDF Upload */}
            <div className="sm:col-span-2">
              <label className="label-text">Upload Terms &amp; Conditions PDF (Max 10MB)</label>
              <label className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-blue-50/40 hover:border-blue-400 cursor-pointer transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <Upload className="w-5 h-5 text-blue-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-700 truncate">
                      {termsFile ? termsFile.name : 'Click to upload signed Terms & Conditions PDF'}
                    </p>
                    <p className="text-xs text-slate-400">
                      {termsFile ? `${(termsFile.size / 1024).toFixed(1)} KB selected` : 'PDF format only'}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-blue-700 bg-blue-100 px-3 py-1 rounded-lg shrink-0">
                  Browse PDF
                </span>
                <input
                  type="file"
                  className="hidden"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setTermsFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={form.allowSalaryDocumentView}
              onChange={(e) => setForm({ ...form, allowSalaryDocumentView: e.target.checked })}
              className="mt-0.5"
            />
            <span>
              <strong>Allow confidential salary &amp; offer PDF access</strong> (Unchecked by default per Alpha Elevators confidentiality policy).
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Creating...' : 'Create Agency'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Agency Modal */}
      <Modal
        open={Boolean(editModal)}
        onClose={() => setEditModal(null)}
        title={`Configure Agency — ${editModal?.name}`}
      >
        {editModal && (
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-text">Agency Name</label>
                <input
                  value={editModal.name}
                  onChange={(e) => setEditModal({ ...editModal, name: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Status</label>
                <select
                  value={editModal.status}
                  onChange={(e) => setEditModal({ ...editModal, status: e.target.value })}
                  className="input-field"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label className="label-text">Contact Person</label>
                <input
                  value={editModal.contactPerson}
                  onChange={(e) => setEditModal({ ...editModal, contactPerson: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Phone</label>
                <input
                  value={editModal.phone}
                  onChange={(e) => setEditModal({ ...editModal, phone: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label-text">Commission Terms</label>
                <input
                  value={editModal.commissionTerms || ''}
                  onChange={(e) => setEditModal({ ...editModal, commissionTerms: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="label-text">Terms &amp; Conditions PDF</label>
                {editModal.termsDocument?.url && (
                  <div className="mb-2 flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-teal-50 border border-teal-200 text-xs">
                    <span className="truncate font-semibold text-teal-900">
                      Current: {editModal.termsDocument.originalName || 'Terms & Conditions.pdf'}
                    </span>
                    <button
                      type="button"
                      onClick={() => openTermsPreview(editModal)}
                      className="text-navy-800 font-bold hover:underline inline-flex items-center gap-1 shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
                    </button>
                  </div>
                )}
                <label className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-blue-50/40 hover:border-blue-400 cursor-pointer transition-colors">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Upload className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="text-xs font-medium text-slate-700 truncate">
                      {editTermsFile
                        ? `${editTermsFile.name} (${(editTermsFile.size / 1024).toFixed(1)} KB)`
                        : editModal.termsDocument?.url
                        ? 'Upload replacement Terms & Conditions PDF'
                        : 'Upload Terms & Conditions PDF'}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-blue-700 bg-blue-100 px-2.5 py-1 rounded-md shrink-0">
                    Browse PDF
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    accept="application/pdf,.pdf"
                    onChange={(e) => setEditTermsFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 bg-amber-50 p-3 rounded-lg border border-amber-200 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editModal.allowSalaryDocumentView)}
                onChange={(e) => setEditModal({ ...editModal, allowSalaryDocumentView: e.target.checked })}
                className="mt-0.5"
              />
              <span>
                <strong>Grant explicit HR permission</strong> for this agency to view candidate salary figures &amp; offer letter PDFs.
              </span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditModal(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Saving...' : 'Save Agency Settings'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Terms & Conditions PDF Preview Modal */}
      <Modal
        open={Boolean(pdfPreviewAgency)}
        onClose={closeTermsPreview}
        title={`Terms & Conditions — ${pdfPreviewAgency?.name}`}
        subtitle={`${pdfPreviewAgency?.agencyCode} • ${pdfPreviewAgency?.termsDocument?.originalName || 'Agreement.pdf'}`}
        maxWidth="max-w-4xl"
      >
        {pdfPreviewAgency && (
          <div className="space-y-3">
            {pdfLoading ? (
              <div className="h-[65vh] flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50">
                <LoadingSpinner label="Loading Terms & Conditions PDF..." />
              </div>
            ) : pdfError ? (
              <div className="h-[35vh] flex flex-col items-center justify-center rounded-lg border border-rose-200 bg-rose-50/60 p-6 text-center">
                <p className="text-sm font-semibold text-rose-800">{pdfError}</p>
                <button onClick={() => openTermsPreview(pdfPreviewAgency)} className="btn-secondary mt-3 text-xs">
                  Retry
                </button>
              </div>
            ) : (
              <object
                data={pdfBlobUrl}
                type="application/pdf"
                className="w-full h-[65vh] rounded-lg border border-slate-200 bg-slate-100"
              >
                <iframe
                  title="Agency Terms and Conditions PDF"
                  src={pdfBlobUrl}
                  className="w-full h-[65vh] rounded-lg border border-slate-200"
                />
              </object>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              {pdfBlobUrl && (
                <>
                  <a href={pdfBlobUrl} target="_blank" rel="noreferrer" className="btn-secondary text-xs">
                    <ExternalLink className="w-4 h-4" /> Open in New Tab
                  </a>
                  <a
                    href={pdfBlobUrl}
                    download={pdfPreviewAgency.termsDocument?.originalName || `${pdfPreviewAgency.agencyCode}_Terms.pdf`}
                    className="btn-primary text-xs"
                  >
                    <Download className="w-4 h-4" /> Download PDF
                  </a>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
