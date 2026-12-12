import { useEffect, useState } from 'react';
import { BadgeCheck, Briefcase, User, Landmark } from 'lucide-react';
import api from '../../services/api';
import { LoadingSpinner, PageHeader, StatusBadge } from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate, formatINR } from '../../utils/formatters';

export default function EmployeeProfilePage() {
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/employees/me')
      .then((res) => setProfile(res.data.data))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your employee profile..." />;
  if (!profile) return null;

  return (
    <div className="space-y-6 max-w-5xl">
      <PageHeader
        title="My Employee Profile"
        subtitle="Your official Alpha Elevators employment record (private and restricted to your account)"
      />

      {/* Profile Header Card */}
      <div className="card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-navy-800 text-tealbrand-400 flex items-center justify-center text-xl font-extrabold">
            {profile.fullName?.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl font-bold text-navy-900">{profile.fullName}</h2>
              <StatusBadge status={profile.status} />
            </div>
            <p className="text-sm text-slate-600 mt-0.5">
              {profile.designation} &bull; {profile.department}
            </p>
            <div className="flex flex-wrap gap-2 mt-2 text-xs">
              <span className="font-mono font-bold px-2.5 py-0.5 rounded bg-navy-800 text-white inline-flex items-center gap-1">
                <BadgeCheck className="w-3.5 h-3.5 text-tealbrand-400" /> {profile.employeeId}
              </span>
              {profile.candidateIdRef && (
                <span className="font-mono font-semibold px-2 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200">
                  Historical Candidate ID: {profile.candidateIdRef}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card p-6 space-y-3 text-sm">
          <h3 className="font-bold text-navy-900 flex items-center gap-2 pb-2 border-b border-slate-100">
            <Briefcase className="w-4 h-4 text-navy-800" /> Employment Details
          </h3>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-slate-400">Designation</p>
              <p className="font-semibold text-navy-900 mt-0.5">{profile.designation}</p>
            </div>
            <div>
              <p className="text-slate-400">Department</p>
              <p className="font-semibold text-navy-900 mt-0.5">{profile.department}</p>
            </div>
            <div>
              <p className="text-slate-400">Reporting Manager</p>
              <p className="font-semibold text-navy-900 mt-0.5">{profile.reportingManager || '—'}</p>
            </div>
            <div>
              <p className="text-slate-400">Date of Joining</p>
              <p className="font-semibold text-navy-900 mt-0.5">{formatDate(profile.dateOfJoining)}</p>
            </div>
            <div>
              <p className="text-slate-400">Employment Type</p>
              <p className="font-semibold text-navy-900 mt-0.5">{profile.employmentType}</p>
            </div>
            <div>
              <p className="text-slate-400">Work Location</p>
              <p className="font-semibold text-navy-900 mt-0.5">{profile.workLocation}</p>
            </div>
          </div>
        </div>

        <div className="card p-6 space-y-3 text-sm">
          <h3 className="font-bold text-navy-900 flex items-center gap-2 pb-2 border-b border-slate-100">
            <User className="w-4 h-4 text-navy-800" /> Personal & Contact
          </h3>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-slate-400">Personal Email</p>
              <p className="font-semibold text-navy-900 mt-0.5 truncate">{profile.email}</p>
            </div>
            <div>
              <p className="text-slate-400">Office Email</p>
              <p className="font-semibold text-navy-900 mt-0.5 truncate">{profile.officeEmail || '—'}</p>
            </div>
            <div>
              <p className="text-slate-400">Mobile (Primary)</p>
              <p className="font-semibold text-navy-900 mt-0.5">{profile.mobile}</p>
            </div>
            <div>
              <p className="text-slate-400">Mobile 2 / Official</p>
              <p className="font-semibold text-navy-900 mt-0.5">{profile.mobile2 || '—'}</p>
            </div>
            <div>
              <p className="text-slate-400">Date of Birth</p>
              <p className="font-semibold text-navy-900 mt-0.5">{formatDate(profile.dob)}</p>
            </div>
            <div>
              <p className="text-slate-400">Gender / Blood Group</p>
              <p className="font-semibold text-navy-900 mt-0.5">
                {profile.gender || '—'} &bull; {profile.bloodGroup || '—'}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Marital Status</p>
              <p className="font-semibold text-navy-900 mt-0.5">{profile.maritalStatus || '—'}</p>
            </div>
            <div>
              <p className="text-slate-400">PAN / UAN</p>
              <p className="font-semibold text-navy-900 mt-0.5">
                {profile.panNumber || '—'} / {profile.uanNumber || '—'}
              </p>
            </div>
            <div className="col-span-2">
              <p className="text-slate-400">Emergency Contact</p>
              <p className="font-semibold text-navy-900 mt-0.5">
                {profile.emergencyContactName
                  ? `${profile.emergencyContactName}${profile.emergencyContactRelationship ? ` (${profile.emergencyContactRelationship})` : ''} — ${profile.emergencyContactPhone || ''}`
                  : '—'}
              </p>
            </div>
            <div className="col-span-2">
              <p className="text-slate-400">Current Address</p>
              <p className="font-semibold text-navy-900 mt-0.5">{profile.currentAddress || '—'}</p>
            </div>
          </div>
        </div>

        <div className="card p-6 space-y-3 text-sm md:col-span-2">
          <h3 className="font-bold text-navy-900 flex items-center gap-2 pb-2 border-b border-slate-100">
            <Landmark className="w-4 h-4 text-navy-800" /> Compensation & Payroll Bank Info
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <p className="text-slate-400">Annual CTC</p>
              <p className="font-bold text-emerald-700 text-sm mt-0.5">{formatINR(profile.salaryDetails?.annualCtc)}</p>
            </div>
            <div>
              <p className="text-slate-400">Gross Monthly</p>
              <p className="font-semibold text-navy-900 mt-0.5">{formatINR(profile.salaryDetails?.grossMonthly)}</p>
            </div>
            <div>
              <p className="text-slate-400">Bank Name</p>
              <p className="font-semibold text-navy-900 mt-0.5">{profile.bankDetails?.bankName || '—'}</p>
            </div>
            <div>
              <p className="text-slate-400">IFSC Code</p>
              <p className="font-semibold text-navy-900 mt-0.5">{profile.bankDetails?.ifscCode || '—'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
