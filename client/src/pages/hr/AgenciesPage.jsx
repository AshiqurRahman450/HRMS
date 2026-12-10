import { useEffect, useState } from 'react';
import { Building2, Plus, Edit3, ShieldAlert, ShieldCheck } from 'lucide-react';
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

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/agencies', form);
      toast.success(res.data.message);
      setAddOpen(false);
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
      await api.put(`/agencies/${editModal._id}`, editModal);
      toast.success('Agency partner settings updated.');
      setEditModal(null);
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
        subtitle="Onboard hiring partner agencies, manage Agency Portal credentials, and control confidential document permissions"
        actions={
          <button onClick={() => setAddOpen(true)} className="btn-primary">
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
                <button onClick={() => setEditModal({ ...a })} className="btn-secondary text-xs py-1.5">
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
        subtitle="Creates an agency profile and dedicated Agency Portal login credentials"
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
    </div>
  );
}
