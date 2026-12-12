import { useEffect, useState } from 'react';
import {
  Building2,
  Plus,
  Edit3,
  ShieldAlert,
  ShieldCheck,
  Upload,
  FileText,
  Eye,
  ExternalLink,
  Download,
} from 'lucide-react';
import api from '../../services/api';
import { EmptyState, LoadingSpinner, Modal, PageHeader, StatusBadge } from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../utils/formatters';

export default function AgenciesPage() {
  const toast = useToast();
  const [agencies, setAgencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editModal, setEditModal] = useState(null);
  const [saving, setSaving] = useState(false);

  const [termsFile, setTermsFile] = useState(null);
  const [editTermsFile, setEditTermsFile] = useState(null);

  const [pdfPreviewAgency, setPdfPreviewAgency] = useState(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState('');
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState('');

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
      setAgencies(res.data.data || []);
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

  return (
    <div className="space-y-5">
      <PageHeader
        title="Recruitment Agencies"
        subtitle="Onboard hiring partner agencies, manage signed Terms & Conditions PDFs, and control confidential permissions"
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

      {loading ? (
        <LoadingSpinner />
      ) : agencies.length === 0 ? (
        <EmptyState title="No recruitment agencies registered" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {agencies.map((a) => (
            <div key={a._id} className="card p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-navy-50 text-navy-800">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-navy-900">{a.name}</h3>
                      <p className="text-xs font-mono text-teal-700 font-semibold">{a.agencyCode}</p>
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <p><strong>Contact:</strong> {a.contactPerson}</p>
                  <p><strong>Phone:</strong> {a.phone}</p>
                  <p className="col-span-2"><strong>Portal Email:</strong> {a.email}</p>
                  {a.gstNumber && <p><strong>GSTIN:</strong> {a.gstNumber}</p>}
                  <p className="col-span-2 text-slate-500"><strong>Terms:</strong> {a.commissionTerms}</p>
                </div>

                {/* Signed Terms & Conditions PDF strip */}
                <div className="mt-3 p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className={`w-4 h-4 shrink-0 ${a.termsDocument?.url ? 'text-teal-700' : 'text-slate-400'}`} />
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
                <div className="mt-4 grid grid-cols-4 gap-2 text-center bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <div>
                    <p className="text-lg font-bold text-navy-900">{a.metrics?.submitted || 0}</p>
                    <p className="text-[10px] uppercase font-semibold text-slate-500">Submitted</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-blue-700">{a.metrics?.shortlisted || 0}</p>
                    <p className="text-[10px] uppercase font-semibold text-slate-500">Shortlisted</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-teal-700">{a.metrics?.selected || 0}</p>
                    <p className="text-[10px] uppercase font-semibold text-slate-500">Selected</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-emerald-700">{a.metrics?.joined || 0}</p>
                    <p className="text-[10px] uppercase font-semibold text-slate-500">Joined</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                    a.allowSalaryDocumentView ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {a.allowSalaryDocumentView ? (
                    <>
                      <ShieldAlert className="w-4 h-4" /> Confidential Salary/Offer Docs: Visible
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" /> Confidential Salary/Offer Docs: Protected
                    </>
                  )}
                </span>
                <button
                  onClick={() => {
                    setEditTermsFile(null);
                    setEditModal({ ...a });
                  }}
                  className="btn-secondary text-xs py-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Configure
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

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
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Primary Contact Person *</label>
              <input required value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Agency Login Email *</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Portal Password *</label>
              <input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Phone Number *</label>
              <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">GST Number</label>
              <input value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} className="input-field" />
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">Commission / Commercial Terms</label>
              <input value={form.commissionTerms} onChange={(e) => setForm({ ...form, commissionTerms: e.target.value })} className="input-field" />
            </div>

            {/* Terms & Conditions PDF Upload */}
            <div className="sm:col-span-2">
              <label className="label-text">Upload Terms & Conditions PDF (Max 10MB)</label>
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
              <strong>Allow confidential salary & offer PDF access</strong> (Unchecked by default per Alpha Elevators confidentiality policy).
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Creating...' : 'Create Agency'}</button>
          </div>
        </form>
      </Modal>

      {/* Edit Agency Modal */}
      <Modal open={Boolean(editModal)} onClose={() => setEditModal(null)} title={`Configure Agency — ${editModal?.name}`}>
        {editModal && (
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-text">Agency Name</label>
                <input value={editModal.name} onChange={(e) => setEditModal({ ...editModal, name: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="label-text">Status</label>
                <select value={editModal.status} onChange={(e) => setEditModal({ ...editModal, status: e.target.value })} className="input-field">
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label className="label-text">Contact Person</label>
                <input value={editModal.contactPerson} onChange={(e) => setEditModal({ ...editModal, contactPerson: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="label-text">Phone</label>
                <input value={editModal.phone} onChange={(e) => setEditModal({ ...editModal, phone: e.target.value })} className="input-field" />
              </div>
              <div className="sm:col-span-2">
                <label className="label-text">Commission Terms</label>
                <input value={editModal.commissionTerms || ''} onChange={(e) => setEditModal({ ...editModal, commissionTerms: e.target.value })} className="input-field" />
              </div>

              <div className="sm:col-span-2">
                <label className="label-text">Terms & Conditions PDF</label>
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
                <strong>Grant explicit HR permission</strong> for this agency to view candidate salary figures & offer letter PDFs.
              </span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditModal(null)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Agency Settings'}</button>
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
