import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Upload, AlertTriangle, CheckCircle2, Eye, FileText, ExternalLink, Download } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal } from './UI';
import { CANDIDATE_SOURCES, extractErrorMessage } from '../utils/formatters';
import { AGENCY_JOB_OPENINGS, JD_DEPARTMENTS } from '../utils/jobDescriptions';

export default function CandidateFormModal({
  open = true,
  inline = false,
  onClose,
  onSuccess,
  title = 'Add New Candidate',
  subtitle = 'Candidate ID will be automatically generated once HR moves the application to Screening.',
}) {
  const { user, branding } = useAuth();
  const toast = useToast();

  const [resumeFile, setResumeFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [duplicateAlert, setDuplicateAlert] = useState(null);
  const [agencies, setAgencies] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [jdModalOpen, setJdModalOpen] = useState(false);

  const isAgency = user?.role === 'agency';

  const departmentOptions = useMemo(() => {
    const merged = [...JD_DEPARTMENTS, ...(branding?.departments || [])];
    return Array.from(new Set(merged.filter(Boolean)));
  }, [branding?.departments]);

  const selectedJob = useMemo(
    () => AGENCY_JOB_OPENINGS.find((j) => j.jobId === selectedJobId) || null,
    [selectedJobId]
  );

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      source: user?.role === 'agency' ? 'Agency' : user?.role === 'employee' ? 'Employee Referral' : 'Direct Walk-in',
      jobId: '',
      applyingPosition: '',
      department: isAgency ? '' : branding?.departments?.[0] || 'Engineering/ Operations',
      location: '',
      experience: 0,
      currentSalary: 0,
      expectedSalary: 0,
    },
  });

  const handleAgencyJobSelect = (jobIdValue) => {
    setSelectedJobId(jobIdValue);
    const job = AGENCY_JOB_OPENINGS.find((j) => j.jobId === jobIdValue);
    if (job) {
      setValue('jobId', job.jobId, { shouldDirty: true });
      setValue('applyingPosition', job.title, { shouldValidate: true, shouldDirty: true });
      setValue('department', job.department, { shouldValidate: true, shouldDirty: true });
      setValue('location', job.location, { shouldValidate: true, shouldDirty: true });
    } else {
      setValue('jobId', '', { shouldDirty: true });
      setValue('applyingPosition', '', { shouldValidate: true, shouldDirty: true });
      setValue('department', '', { shouldDirty: true });
      setValue('location', '', { shouldDirty: true });
    }
  };

  const selectedSource = watch('source');

  useEffect(() => {
    if (user?.role === 'hr' && (open || inline)) {
      api.get('/agencies?status=Active').then((r) => setAgencies(r.data.data || [])).catch(() => {});
      api.get('/employees?limit=100').then((r) => setEmployees(r.data.data || [])).catch(() => {});
    }
  }, [user?.role, open, inline]);

  const submitForm = async (values, allowDuplicateOverride = false) => {
    setSubmitting(true);
    setDuplicateAlert(null);
    try {
      const fd = new FormData();
      Object.entries(values).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') fd.append(k, v);
      });
      if (allowDuplicateOverride) fd.append('allowDuplicateOverride', 'true');
      if (resumeFile) fd.append('resume', resumeFile);

      const res = await api.post('/candidates', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(res.data.message || 'Candidate submitted successfully.');
      reset();
      setSelectedJobId('');
      setResumeFile(null);
      if (onSuccess) onSuccess(res.data.data);
      if (onClose) onClose();
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.code === 'DUPLICATE_CANDIDATE') {
        setDuplicateAlert({
          message: err.response.data.message,
          duplicate: err.response.data.duplicate,
          pendingValues: values,
        });
      } else {
        toast.error(extractErrorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const formContent = (
    <form onSubmit={handleSubmit((vals) => submitForm(vals, false))} className="space-y-5">
      {duplicateAlert && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-sm">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-bold">Duplicate Candidate Detected</p>
              <p className="text-xs mt-1">{duplicateAlert.message}</p>
              {user?.role === 'hr' && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => submitForm(duplicateAlert.pendingValues, true)}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
                  >
                    Submit Anyway & Flag for Duplicate Review
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="label-text">Candidate Full Name *</label>
          <input
            {...register('name', { required: 'Candidate name is required' })}
            placeholder="e.g., Ramesh Kumar S"
            className="input-field"
          />
          {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name.message}</p>}
        </div>

        <div>
          <label className="label-text">Mobile Number *</label>
          <input
            {...register('mobile', {
              required: 'Mobile number is required',
              minLength: { value: 10, message: 'Enter at least 10 digits' },
            })}
            placeholder="10-digit mobile number"
            className="input-field"
          />
          {errors.mobile && <p className="text-xs text-rose-600 mt-1">{errors.mobile.message}</p>}
        </div>

        <div>
          <label className="label-text">Email Address *</label>
          <input
            type="email"
            {...register('email', { required: 'Valid email address is required' })}
            placeholder="candidate@email.com"
            className="input-field"
          />
          {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>}
        </div>

        {isAgency ? (
          <>
            <div className="sm:col-span-2">
              <label className="label-text">Applying Position (Job ID) *</label>
              <input type="hidden" {...register('jobId')} />
              <input
                type="hidden"
                {...register('applyingPosition', { required: 'Please select an applying position' })}
              />
              <div className="flex flex-col sm:flex-row gap-2.5">
                <select
                  value={selectedJobId}
                  onChange={(e) => handleAgencyJobSelect(e.target.value)}
                  className="input-field flex-1"
                >
                  <option value="">-- Select Applying Position with Job ID --</option>
                  {AGENCY_JOB_OPENINGS.map((job) => (
                    <option key={job.jobId} value={job.jobId}>
                      {job.jobId} — {job.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedJob}
                  onClick={() => setJdModalOpen(true)}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all shrink-0 ${
                    selectedJob
                      ? 'bg-navy-800 text-white hover:bg-navy-700 shadow-sm cursor-pointer'
                      : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                  }`}
                >
                  <Eye className="w-4 h-4" /> View JD
                </button>
              </div>
              {errors.applyingPosition && (
                <p className="text-xs text-rose-600 mt-1">{errors.applyingPosition.message}</p>
              )}
              {selectedJob && (
                <div className="mt-2 px-3 py-2 rounded-lg bg-teal-50/70 border border-teal-200 text-xs text-teal-950 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-mono font-bold text-teal-800">{selectedJob.jobId}</span>
                    <span>&bull; <strong>Dept:</strong> {selectedJob.department}</span>
                    <span>&bull; <strong>Location:</strong> {selectedJob.location}</span>
                    <span>&bull; <strong>Exp:</strong> {selectedJob.experienceHint}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setJdModalOpen(true)}
                    className="font-semibold text-navy-800 hover:text-blue-700 inline-flex items-center gap-1 underline"
                  >
                    <FileText className="w-3.5 h-3.5" /> Open JD PDF
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="label-text">Department *</label>
              <select {...register('department', { required: 'Department is required' })} className="input-field">
                <option value="">-- Auto-filled from Selected Job --</option>
                {departmentOptions.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
              {errors.department && <p className="text-xs text-rose-600 mt-1">{errors.department.message}</p>}
            </div>

            <div>
              <label className="label-text">Location / City *</label>
              <input
                {...register('location', { required: 'Location is required' })}
                placeholder="Auto-filled from Selected Job"
                className="input-field"
              />
              {errors.location && <p className="text-xs text-rose-600 mt-1">{errors.location.message}</p>}
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="label-text">Location / City *</label>
              <input
                {...register('location', { required: 'Location is required' })}
                placeholder="e.g., Chennai, Coimbatore"
                className="input-field"
              />
              {errors.location && <p className="text-xs text-rose-600 mt-1">{errors.location.message}</p>}
            </div>

            <div>
              <label className="label-text">Applying Position *</label>
              <input
                {...register('applyingPosition', { required: 'Applying position is required' })}
                placeholder="e.g., Technician, Service Engineer"
                className="input-field"
              />
              {errors.applyingPosition && (
                <p className="text-xs text-rose-600 mt-1">{errors.applyingPosition.message}</p>
              )}
            </div>

            <div>
              <label className="label-text">Department *</label>
              <select {...register('department', { required: 'Department is required' })} className="input-field">
                {departmentOptions.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        <div>
          <label className="label-text">Highest Qualification *</label>
          <input
            {...register('qualification', { required: 'Qualification is required' })}
            placeholder="e.g., B.E. Electrical, Diploma Mechanical, ITI"
            className="input-field"
          />
          {errors.qualification && <p className="text-xs text-rose-600 mt-1">{errors.qualification.message}</p>}
        </div>

        <div>
          <label className="label-text">Total Experience (Years)</label>
          <input type="number" step="0.5" min="0" {...register('experience')} className="input-field" />
        </div>

        <div>
          <label className="label-text">Current / Last Company</label>
          <input {...register('currentCompany')} placeholder="Company name" className="input-field" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label-text">Current CTC (₹/Yr)</label>
            <input type="number" min="0" {...register('currentSalary')} className="input-field" />
          </div>
          <div>
            <label className="label-text">Expected CTC (₹/Yr)</label>
            <input type="number" min="0" {...register('expectedSalary')} className="input-field" />
          </div>
        </div>

        {/* HR-only source selection */}
        {user?.role === 'hr' && (
          <>
            <div>
              <label className="label-text">Candidate Source *</label>
              <select {...register('source')} className="input-field">
                {CANDIDATE_SOURCES.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </div>

            {selectedSource === 'Agency' && (
              <div>
                <label className="label-text">Recruitment Agency *</label>
                <select {...register('agencyId', { required: 'Select an agency' })} className="input-field">
                  <option value="">Choose Recruitment Agency</option>
                  {agencies.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name} ({a.agencyCode})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selectedSource === 'Employee Referral' && (
              <div>
                <label className="label-text">Referring Employee *</label>
                <select {...register('referredByEmployeeId', { required: 'Select referring employee' })} className="input-field">
                  <option value="">Choose Employee</option>
                  {employees.map((e) => (
                    <option key={e._id} value={e._id}>
                      {e.fullName} ({e.employeeId})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </>
        )}

        {/* Resume Upload */}
        <div className="sm:col-span-2">
          <label className="label-text">Resume Attachment (PDF, DOC, DOCX — Max 5MB)</label>
          <label className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-blue-50/40 hover:border-blue-400 cursor-pointer transition-colors">
            <div className="flex items-center gap-3 min-w-0">
              <Upload className="w-5 h-5 text-blue-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-700 truncate">
                  {resumeFile ? resumeFile.name : 'Click to attach candidate resume'}
                </p>
                <p className="text-xs text-slate-400">
                  {resumeFile ? `${(resumeFile.size / 1024).toFixed(1)} KB selected` : 'PDF or Word document'}
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-blue-700 bg-blue-100 px-3 py-1 rounded-lg shrink-0">
              Browse
            </span>
            <input
              type="file"
              className="hidden"
              accept=".pdf,.doc,.docx"
              onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        {user?.role === 'hr' && (
          <div className="sm:col-span-2">
            <label className="label-text">Initial HR Remarks</label>
            <textarea
              rows={2}
              {...register('hrRemarks')}
              placeholder="Screening notes, notice period, availability..."
              className="input-field"
            />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
        <p className="text-xs text-slate-500 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
          Source auto-tagged as{' '}
          <strong>
            {user?.role === 'agency'
              ? `Agency (${user?.agencyRef?.name || 'Partner'})`
              : user?.role === 'employee'
              ? `Employee Referral (${user?.name})`
              : selectedSource}
          </strong>
        </p>
        <div className="flex items-center gap-2">
          {!inline && (
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
          )}
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Submitting...' : 'Submit Candidate'}
          </button>
        </div>
      </div>
    </form>
  );

  const jdPreviewModal = (
    <Modal
      open={jdModalOpen && Boolean(selectedJob)}
      onClose={() => setJdModalOpen(false)}
      title={selectedJob ? `Job Description — ${selectedJob.title}` : 'Job Description'}
      subtitle={selectedJob ? `Job ID: ${selectedJob.jobId} • ${selectedJob.docRef}` : ''}
      maxWidth="max-w-4xl"
    >
      {selectedJob && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <div>
              <p className="text-slate-400 uppercase font-semibold text-[10px]">Job ID</p>
              <p className="font-mono font-bold text-teal-700 mt-0.5">{selectedJob.jobId}</p>
            </div>
            <div>
              <p className="text-slate-400 uppercase font-semibold text-[10px]">Department</p>
              <p className="font-semibold text-navy-900 mt-0.5">{selectedJob.department}</p>
            </div>
            <div>
              <p className="text-slate-400 uppercase font-semibold text-[10px]">Location</p>
              <p className="font-semibold text-navy-900 mt-0.5">{selectedJob.location}</p>
            </div>
            <div>
              <p className="text-slate-400 uppercase font-semibold text-[10px]">Employment Type</p>
              <p className="font-medium text-slate-700 mt-0.5">{selectedJob.employmentType}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-slate-400 uppercase font-semibold text-[10px]">Reports To</p>
              <p className="font-medium text-slate-700 mt-0.5">{selectedJob.reportsTo}</p>
            </div>
          </div>

          <object
            data={selectedJob.pdfUrl}
            type="application/pdf"
            className="w-full h-[64vh] rounded-lg border border-slate-200 bg-slate-100"
          >
            <iframe
              title={`JD PDF ${selectedJob.jobId}`}
              src={selectedJob.pdfUrl}
              className="w-full h-[64vh] rounded-lg border border-slate-200"
            />
          </object>

          <div className="flex flex-wrap justify-end gap-2">
            <a
              href={selectedJob.pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary text-xs"
            >
              <ExternalLink className="w-4 h-4" /> Open in New Tab
            </a>
            <a
              href={selectedJob.pdfUrl}
              download={`${selectedJob.jobId}_${selectedJob.title.replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`}
              className="btn-primary text-xs"
            >
              <Download className="w-4 h-4" /> Download JD PDF
            </a>
          </div>
        </div>
      )}
    </Modal>
  );

  if (inline) {
    return (
      <>
        <div className="card p-6">{formContent}</div>
        {jdPreviewModal}
      </>
    );
  }

  return (
    <>
      <Modal open={open} onClose={onClose} title={title} subtitle={subtitle} maxWidth="max-w-3xl">
        {formContent}
      </Modal>
      {jdPreviewModal}
    </>
  );
}
