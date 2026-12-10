import { useEffect, useState } from 'react';
import { UserPlus, Search, Eye, Edit3, BadgeCheck } from 'lucide-react';
import api from '../../services/api';
import {
  EmptyState,
  LoadingSpinner,
  Modal,
  PageHeader,
  Pagination,
  StatusBadge,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate, formatINR, toInputDate } from '../../utils/formatters';

export default function EmployeesPage() {
  const { branding } = useAuth();
  const toast = useToast();

  const [employees, setEmployees] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('all');
  const [page, setPage] = useState(1);

  const [addOpen, setAddOpen] = useState(false);
  const [detailEmp, setDetailEmp] = useState(null);
  const [editEmp, setEditEmp] = useState(null);
  const [saving, setSaving] = useState(false);

  const [newForm, setNewForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    designation: '',
    department: branding?.departments?.[0] || 'Engineering & Design',
    reportingManager: '',
    dateOfJoining: toInputDate(new Date()),
    employmentType: 'Permanent',
    workLocation: 'Chennai',
    annualCtc: 500000,
    password: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
        ...(search ? { search } : {}),
        ...(department !== 'all' ? { department } : {}),
      });
      const res = await api.get(`/employees?${params.toString()}`);
      setEmployees(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [page, department]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/employees', newForm);
      toast.success(res.data.message);
      setAddOpen(false);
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
      await api.put(`/employees/${editEmp._id}`, {
        fullName: editEmp.fullName,
        designation: editEmp.designation,
        department: editEmp.department,
        reportingManager: editEmp.reportingManager,
        workLocation: editEmp.workLocation,
        status: editEmp.status,
      });
      toast.success('Employee profile updated.');
      setEditEmp(null);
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
        title="Employee Directory"
        subtitle="Manage Alpha Elevators workforce records with historical Candidate ID linkage"
        actions={
          <button onClick={() => setAddOpen(true)} className="btn-primary">
            <UserPlus className="w-4 h-4" /> Add Employee Record
          </button>
        }
      />

      <div className="card p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            load();
          }}
          className="flex flex-wrap gap-3"
        >
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Employee ID (AE-EMP-...), Candidate ID, name, email..."
              className="input-field pl-10"
            />
          </div>
          <select value={department} onChange={(e) => setDepartment(e.target.value)} className="input-field w-auto">
            <option value="all">All Departments</option>
            {(branding?.departments || []).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <button type="submit" className="btn-primary">
            Search
          </button>
        </form>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : employees.length === 0 ? (
          <EmptyState title="No employees found" description="Converted candidates or manually added employees will appear here." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Employee & IDs</th>
                    <th className="py-3.5 px-4">Designation & Dept</th>
                    <th className="py-3.5 px-4">Contact</th>
                    <th className="py-3.5 px-4">DOJ & CTC</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees.map((e) => (
                    <tr key={e._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-navy-900">{e.fullName}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px]">
                          <span className="font-mono font-bold px-2 py-0.5 rounded bg-navy-800 text-white">
                            {e.employeeId}
                          </span>
                          {e.candidateIdRef && (
                            <span className="font-mono font-semibold px-1.5 py-0.5 rounded bg-teal-50 text-teal-700">
                              Ref: {e.candidateIdRef}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-800">{e.designation}</p>
                        <p className="text-xs text-slate-500">
                          {e.department} &bull; {e.workLocation}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        <p>{e.email}</p>
                        <p className="text-slate-400">{e.mobile}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <p className="font-semibold text-navy-900">{formatDate(e.dateOfJoining)}</p>
                        <p className="text-slate-500">{formatINR(e.salaryDetails?.annualCtc)} / yr</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={e.status} />
                        {e.userRef && !e.userRef.isActivated && (
                          <p className="text-[10px] text-amber-600 font-semibold mt-1">Pending Activation</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => setDetailEmp(e)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setEditEmp({ ...e })}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                            title="Edit Employee"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </div>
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

      {/* Create Employee Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Create Employee Record"
        subtitle="Generates a unique AE-EMP-YYYY-XXXX ID and creates an Employee Portal login"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Full Name *</label>
              <input required value={newForm.fullName} onChange={(e) => setNewForm({ ...newForm, fullName: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Work Email *</label>
              <input type="email" required value={newForm.email} onChange={(e) => setNewForm({ ...newForm, email: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Mobile *</label>
              <input required value={newForm.mobile} onChange={(e) => setNewForm({ ...newForm, mobile: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Designation *</label>
              <input required value={newForm.designation} onChange={(e) => setNewForm({ ...newForm, designation: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Department *</label>
              <select value={newForm.department} onChange={(e) => setNewForm({ ...newForm, department: e.target.value })} className="input-field">
                {(branding?.departments || []).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Reporting Manager</label>
              <input value={newForm.reportingManager} onChange={(e) => setNewForm({ ...newForm, reportingManager: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Date of Joining</label>
              <input type="date" value={newForm.dateOfJoining} onChange={(e) => setNewForm({ ...newForm, dateOfJoining: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Annual CTC (INR)</label>
              <input type="number" value={newForm.annualCtc} onChange={(e) => setNewForm({ ...newForm, annualCtc: Number(e.target.value) })} className="input-field" />
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">Initial Password (Optional — leave blank to email activation link)</label>
              <input
                type="password"
                placeholder="Leave blank to send activation email"
                value={newForm.password}
                onChange={(e) => setNewForm({ ...newForm, password: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Creating...' : 'Create Employee'}</button>
          </div>
        </form>
      </Modal>

      {/* View Detail Modal */}
      <Modal
        open={Boolean(detailEmp)}
        onClose={() => setDetailEmp(null)}
        title={`Employee Profile — ${detailEmp?.fullName}`}
        subtitle={`Official ID: ${detailEmp?.employeeId}${detailEmp?.candidateIdRef ? ` • Historical Candidate ID: ${detailEmp.candidateIdRef}` : ''}`}
      >
        {detailEmp && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="font-bold text-navy-900 text-sm mb-2 flex items-center gap-1.5">
                <BadgeCheck className="w-4 h-4 text-teal-600" /> Employment Details
              </p>
              <p><strong>Employee ID:</strong> {detailEmp.employeeId}</p>
              <p><strong>Historical Candidate ID:</strong> {detailEmp.candidateIdRef || 'Direct Entry'}</p>
              <p><strong>Designation:</strong> {detailEmp.designation}</p>
              <p><strong>Department:</strong> {detailEmp.department}</p>
              <p><strong>Manager:</strong> {detailEmp.reportingManager || '—'}</p>
              <p><strong>DOJ:</strong> {formatDate(detailEmp.dateOfJoining)}</p>
              <p><strong>Location:</strong> {detailEmp.workLocation}</p>
              <p><strong>Approved By:</strong> {detailEmp.onboardingApprovedBy?.name || '—'}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="font-bold text-navy-900 text-sm mb-2">Compensation & Contact</p>
              <p><strong>Email:</strong> {detailEmp.email}</p>
              <p><strong>Mobile:</strong> {detailEmp.mobile}</p>
              <p><strong>Annual CTC:</strong> {formatINR(detailEmp.salaryDetails?.annualCtc)}</p>
              <p><strong>Gross Monthly:</strong> {formatINR(detailEmp.salaryDetails?.grossMonthly)}</p>
              <p><strong>Bank:</strong> {detailEmp.bankDetails?.bankName || '—'} ({detailEmp.bankDetails?.ifscCode || '—'})</p>
              <p><strong>Permanent Address:</strong> {detailEmp.permanentAddress || '—'}</p>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Employee Modal */}
      <Modal
        open={Boolean(editEmp)}
        onClose={() => setEditEmp(null)}
        title={`Edit Employee — ${editEmp?.employeeId}`}
        maxWidth="max-w-lg"
      >
        {editEmp && (
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-text">Full Name</label>
                <input value={editEmp.fullName} onChange={(e) => setEditEmp({ ...editEmp, fullName: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="label-text">Status</label>
                <select value={editEmp.status} onChange={(e) => setEditEmp({ ...editEmp, status: e.target.value })} className="input-field">
                  <option value="Active">Active</option>
                  <option value="On Notice">On Notice</option>
                  <option value="Resigned">Resigned</option>
                  <option value="Terminated">Terminated</option>
                </select>
              </div>
              <div>
                <label className="label-text">Designation</label>
                <input value={editEmp.designation} onChange={(e) => setEditEmp({ ...editEmp, designation: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="label-text">Department</label>
                <input value={editEmp.department} onChange={(e) => setEditEmp({ ...editEmp, department: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="label-text">Reporting Manager</label>
                <input value={editEmp.reportingManager || ''} onChange={(e) => setEditEmp({ ...editEmp, reportingManager: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="label-text">Work Location</label>
                <input value={editEmp.workLocation || ''} onChange={(e) => setEditEmp({ ...editEmp, workLocation: e.target.value })} className="input-field" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditEmp(null)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
