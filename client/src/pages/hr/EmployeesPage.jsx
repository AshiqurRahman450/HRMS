import { useEffect, useState } from 'react';
import {
  UserPlus,
  Search,
  Eye,
  Edit3,
  BadgeCheck,
  FileSpreadsheet,
  User,
  PhoneCall,
  HeartHandshake,
  Briefcase,
  Copy,
} from 'lucide-react';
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

function createBlankEmployeeForm(defaultDept = 'Engineering/ Operations', approverName = '') {
  return {
    // A. Personal Details
    fullName: '',
    designation: '',
    dob: '',
    panNumber: '',
    aadharNumber: '',
    gender: '',
    uanNumber: '',
    pfNumber: '',
    esiNumber: '',
    insuranceNumber: '',
    bloodGroup: '',
    maritalStatus: '',
    mobile: '',
    mobile2: '',
    email: '',
    officeEmail: '',
    presentAddressDetails: { address1: '', address2: '', city: '', state: '', pinCode: '' },
    permanentAddressDetails: { address1: '', address2: '', city: '', state: '', pinCode: '' },
    education1: '',
    education2: '',
    lastWorkingCompany: '',
    prevTotalExp: '',
    aeExp: '',
    // B. Emergency Contact
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelationship: '',
    // C. Family Details
    spouseName: '',
    spouseDob: '',
    dateOfAnniversary: '',
    kid1Name: '',
    kid1Dob: '',
    kid2Name: '',
    kid2Dob: '',
    // D. Office Use Only / EMP Master
    employeeId: '',
    dateOfJoining: toInputDate(new Date()),
    department: defaultDept,
    employmentType: 'Permanent',
    costCode: '',
    annualCtc: 0,
    reportingManager: '',
    approvedByName: approverName,
    aeDoa: '',
    saDate: '',
    referralSource: '',
    catLevel: '',
    jdId: '',
    positionId: '',
    appraiser1: '',
    appraiser2: '',
    workLocation: 'Chennai',
    status: 'Active',
    notes: '',
    password: '',
  };
}

function mapEmployeeToForm(e) {
  return {
    _id: e._id,
    employeeId: e.employeeId || '',
    fullName: e.fullName || '',
    designation: e.designation || '',
    dob: toInputDate(e.dob),
    panNumber: e.panNumber || '',
    aadharNumber: e.aadharNumber || '',
    gender: e.gender || '',
    uanNumber: e.uanNumber || '',
    pfNumber: e.pfNumber || '',
    esiNumber: e.esiNumber || '',
    insuranceNumber: e.insuranceNumber || '',
    bloodGroup: e.bloodGroup || '',
    maritalStatus: e.maritalStatus || '',
    mobile: e.mobile || '',
    mobile2: e.mobile2 || '',
    email: e.email || '',
    officeEmail: e.officeEmail || '',
    presentAddressDetails: {
      address1: e.presentAddressDetails?.address1 || e.currentAddress || '',
      address2: e.presentAddressDetails?.address2 || '',
      city: e.presentAddressDetails?.city || '',
      state: e.presentAddressDetails?.state || '',
      pinCode: e.presentAddressDetails?.pinCode || '',
    },
    permanentAddressDetails: {
      address1: e.permanentAddressDetails?.address1 || e.permanentAddress || '',
      address2: e.permanentAddressDetails?.address2 || '',
      city: e.permanentAddressDetails?.city || '',
      state: e.permanentAddressDetails?.state || '',
      pinCode: e.permanentAddressDetails?.pinCode || '',
    },
    education1: e.education1 || '',
    education2: e.education2 || '',
    lastWorkingCompany: e.lastWorkingCompany || '',
    prevTotalExp: e.prevTotalExp || '',
    aeExp: e.aeExp || '',
    emergencyContactName: e.emergencyContactName || '',
    emergencyContactPhone: e.emergencyContactPhone || '',
    emergencyContactRelationship: e.emergencyContactRelationship || '',
    spouseName: e.spouseName || '',
    spouseDob: toInputDate(e.spouseDob),
    dateOfAnniversary: toInputDate(e.dateOfAnniversary),
    kid1Name: e.kid1Name || '',
    kid1Dob: toInputDate(e.kid1Dob),
    kid2Name: e.kid2Name || '',
    kid2Dob: toInputDate(e.kid2Dob),
    dateOfJoining: toInputDate(e.dateOfJoining),
    department: e.department || '',
    employmentType: e.employmentType || 'Permanent',
    costCode: e.costCode || '',
    annualCtc: e.salaryDetails?.annualCtc || 0,
    reportingManager: e.reportingManager || '',
    approvedByName: e.approvedByName || e.onboardingApprovedBy?.name || '',
    aeDoa: toInputDate(e.aeDoa),
    saDate: toInputDate(e.saDate),
    referralSource: e.referralSource || '',
    catLevel: e.catLevel || '',
    jdId: e.jdId || '',
    positionId: e.positionId || '',
    appraiser1: e.appraiser1 || '',
    appraiser2: e.appraiser2 || '',
    workLocation: e.workLocation || 'Chennai',
    status: e.status || 'Active',
    notes: e.notes || '',
    password: '',
  };
}

function EmployeeFormSections({ form, setForm, isEdit, departments }) {
  const [section, setSection] = useState('personal');

  const updateAddr = (which, key, value) => {
    setForm({
      ...form,
      [which]: {
        ...(form[which] || {}),
        [key]: value,
      },
    });
  };

  const copyPresentToPermanent = () => {
    setForm({
      ...form,
      permanentAddressDetails: { ...(form.presentAddressDetails || {}) },
    });
  };

  const tabs = [
    { key: 'personal', label: 'A. Personal Details', icon: User },
    { key: 'emergency', label: 'B. Emergency Contact', icon: PhoneCall },
    { key: 'family', label: 'C. Family Details', icon: HeartHandshake },
    { key: 'office', label: 'D. Office Use & EMP Master', icon: Briefcase },
  ];

  return (
    <div className="space-y-4">
      {/* Section Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = section === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setSection(t.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                active
                  ? 'bg-navy-800 text-white border-navy-800'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* SECTION A: PERSONAL DETAILS */}
      {section === 'personal' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="label-text">Full Name *</label>
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Designation *</label>
              <input
                required
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Date of Birth (DOB)</label>
              <input
                type="date"
                value={form.dob}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">PAN Number</label>
              <input
                placeholder="ABCDE1234F"
                value={form.panNumber}
                onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })}
                className="input-field uppercase font-mono"
              />
            </div>
            <div>
              <label className="label-text">Aadhar Number</label>
              <input
                placeholder="12-digit Aadhar"
                value={form.aadharNumber}
                onChange={(e) => setForm({ ...form, aadharNumber: e.target.value })}
                className="input-field font-mono"
              />
            </div>
            <div>
              <label className="label-text">Gender</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="input-field"
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>

            <div>
              <label className="label-text">Blood Group</label>
              <input
                placeholder="e.g., O+, B+, AB+"
                value={form.bloodGroup}
                onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Marital Status</label>
              <select
                value={form.maritalStatus}
                onChange={(e) => setForm({ ...form, maritalStatus: e.target.value })}
                className="input-field"
              >
                <option value="">Select Status</option>
                <option value="Single">Single</option>
                <option value="Married">Married</option>
                <option value="Divorced">Divorced</option>
                <option value="Widowed">Widowed</option>
              </select>
            </div>
            <div>
              <label className="label-text">UAN Number</label>
              <input
                value={form.uanNumber}
                onChange={(e) => setForm({ ...form, uanNumber: e.target.value })}
                className="input-field font-mono"
              />
            </div>

            <div>
              <label className="label-text">PF Number</label>
              <input
                value={form.pfNumber}
                onChange={(e) => setForm({ ...form, pfNumber: e.target.value })}
                className="input-field font-mono"
              />
            </div>
            <div>
              <label className="label-text">ESI Number</label>
              <input
                value={form.esiNumber}
                onChange={(e) => setForm({ ...form, esiNumber: e.target.value })}
                className="input-field font-mono"
              />
            </div>
            <div>
              <label className="label-text">Insurance Number</label>
              <input
                value={form.insuranceNumber}
                onChange={(e) => setForm({ ...form, insuranceNumber: e.target.value })}
                className="input-field font-mono"
              />
            </div>

            <div>
              <label className="label-text">Mobile Number 1 *</label>
              <input
                required
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Mobile Number 2 / Official No</label>
              <input
                value={form.mobile2}
                onChange={(e) => setForm({ ...form, mobile2: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Email ID (Personal / Login) *</label>
              <input
                type="email"
                required
                disabled={isEdit}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-field disabled:bg-slate-100"
              />
            </div>

            <div>
              <label className="label-text">Office Email ID</label>
              <input
                type="email"
                placeholder="name@alphaelevators.in"
                value={form.officeEmail}
                onChange={(e) => setForm({ ...form, officeEmail: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Education Qualification (Edu 1)</label>
              <input
                placeholder="e.g., B.E. Mechanical, ITI, MBA"
                value={form.education1}
                onChange={(e) => setForm({ ...form, education1: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Additional Qualification (Edu 2)</label>
              <input
                placeholder="Diploma / Certification"
                value={form.education2}
                onChange={(e) => setForm({ ...form, education2: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Last Working Company</label>
              <input
                value={form.lastWorkingCompany}
                onChange={(e) => setForm({ ...form, lastWorkingCompany: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Previous Total Exp</label>
              <input
                placeholder="e.g., 4.5 yrs"
                value={form.prevTotalExp}
                onChange={(e) => setForm({ ...form, prevTotalExp: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">AE Experience (Auto if blank)</label>
              <input
                placeholder="Auto-calculated from DOJ"
                value={form.aeExp}
                onChange={(e) => setForm({ ...form, aeExp: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          {/* Present Address */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-navy-900">Present Address</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input
                placeholder="Address Line 1"
                value={form.presentAddressDetails?.address1 || ''}
                onChange={(e) => updateAddr('presentAddressDetails', 'address1', e.target.value)}
                className="input-field sm:col-span-2 lg:col-span-2"
              />
              <input
                placeholder="Address Line 2 / Landmark"
                value={form.presentAddressDetails?.address2 || ''}
                onChange={(e) => updateAddr('presentAddressDetails', 'address2', e.target.value)}
                className="input-field"
              />
              <input
                placeholder="City"
                value={form.presentAddressDetails?.city || ''}
                onChange={(e) => updateAddr('presentAddressDetails', 'city', e.target.value)}
                className="input-field"
              />
              <input
                placeholder="State"
                value={form.presentAddressDetails?.state || ''}
                onChange={(e) => updateAddr('presentAddressDetails', 'state', e.target.value)}
                className="input-field"
              />
              <input
                placeholder="Pin Code"
                value={form.presentAddressDetails?.pinCode || ''}
                onChange={(e) => updateAddr('presentAddressDetails', 'pinCode', e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          {/* Permanent Address */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-navy-900">Permanent Address</p>
              <button
                type="button"
                onClick={copyPresentToPermanent}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline"
              >
                <Copy className="w-3 h-3" /> Same as Present Address
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input
                placeholder="Address Line 1"
                value={form.permanentAddressDetails?.address1 || ''}
                onChange={(e) => updateAddr('permanentAddressDetails', 'address1', e.target.value)}
                className="input-field sm:col-span-2 lg:col-span-2"
              />
              <input
                placeholder="Address Line 2 / Landmark"
                value={form.permanentAddressDetails?.address2 || ''}
                onChange={(e) => updateAddr('permanentAddressDetails', 'address2', e.target.value)}
                className="input-field"
              />
              <input
                placeholder="City"
                value={form.permanentAddressDetails?.city || ''}
                onChange={(e) => updateAddr('permanentAddressDetails', 'city', e.target.value)}
                className="input-field"
              />
              <input
                placeholder="State"
                value={form.permanentAddressDetails?.state || ''}
                onChange={(e) => updateAddr('permanentAddressDetails', 'state', e.target.value)}
                className="input-field"
              />
              <input
                placeholder="Pin Code"
                value={form.permanentAddressDetails?.pinCode || ''}
                onChange={(e) => updateAddr('permanentAddressDetails', 'pinCode', e.target.value)}
                className="input-field"
              />
            </div>
          </div>
        </div>
      )}

      {/* SECTION B: EMERGENCY CONTACT */}
      {section === 'emergency' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-2">
          <div>
            <label className="label-text">Contact Name</label>
            <input
              placeholder="Emergency contact full name"
              value={form.emergencyContactName}
              onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Contact Number</label>
            <input
              placeholder="10-digit contact number"
              value={form.emergencyContactPhone}
              onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Relationship</label>
            <input
              placeholder="e.g., Father, Spouse, Brother"
              value={form.emergencyContactRelationship}
              onChange={(e) => setForm({ ...form, emergencyContactRelationship: e.target.value })}
              className="input-field"
            />
          </div>
        </div>
      )}

      {/* SECTION C: FAMILY DETAILS */}
      {section === 'family' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
          <div>
            <label className="label-text">Spouse Name</label>
            <input
              value={form.spouseName}
              onChange={(e) => setForm({ ...form, spouseName: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Spouse Date of Birth</label>
            <input
              type="date"
              value={form.spouseDob}
              onChange={(e) => setForm({ ...form, spouseDob: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Date of Anniversary (DOA)</label>
            <input
              type="date"
              value={form.dateOfAnniversary}
              onChange={(e) => setForm({ ...form, dateOfAnniversary: e.target.value })}
              className="input-field max-w-xs"
            />
          </div>
          <div>
            <label className="label-text">Kid 1 Name</label>
            <input
              value={form.kid1Name}
              onChange={(e) => setForm({ ...form, kid1Name: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Kid 1 Date of Birth</label>
            <input
              type="date"
              value={form.kid1Dob}
              onChange={(e) => setForm({ ...form, kid1Dob: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Kid 2 Name</label>
            <input
              value={form.kid2Name}
              onChange={(e) => setForm({ ...form, kid2Name: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Kid 2 Date of Birth</label>
            <input
              type="date"
              value={form.kid2Dob}
              onChange={(e) => setForm({ ...form, kid2Dob: e.target.value })}
              className="input-field"
            />
          </div>
        </div>
      )}

      {/* SECTION D: OFFICE USE ONLY & EMP MASTER */}
      {section === 'office' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 py-2">
          <div>
            <label className="label-text">Employee ID {isEdit ? '' : '(Blank = Auto AE-EMP)'}</label>
            <input
              disabled={isEdit}
              placeholder="Auto AE-EMP-2026-XXXX"
              value={form.employeeId}
              onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
              className="input-field font-mono disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="label-text">Date of Joining (DOJ) *</label>
            <input
              type="date"
              required
              value={form.dateOfJoining}
              onChange={(e) => setForm({ ...form, dateOfJoining: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Department *</label>
            <select
              required
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="input-field"
            >
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text">Employment Type</label>
            <select
              value={form.employmentType}
              onChange={(e) => setForm({ ...form, employmentType: e.target.value })}
              className="input-field"
            >
              <option value="Permanent">Permanent</option>
              <option value="Contract">Contract</option>
              <option value="Probationary">Probationary</option>
              <option value="Trainee">Trainee</option>
              <option value="Intern">Intern</option>
            </select>
          </div>
          <div>
            <label className="label-text">Cost Code</label>
            <input
              placeholder="e.g., CC-OPS-01"
              value={form.costCode}
              onChange={(e) => setForm({ ...form, costCode: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Annual CTC (INR)</label>
            <input
              type="number"
              min="0"
              value={form.annualCtc}
              onChange={(e) => setForm({ ...form, annualCtc: Number(e.target.value) })}
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">Reporting To / Manager</label>
            <input
              value={form.reportingManager}
              onChange={(e) => setForm({ ...form, reportingManager: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Approved By</label>
            <input
              value={form.approvedByName}
              onChange={(e) => setForm({ ...form, approvedByName: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Work Location</label>
            <input
              value={form.workLocation}
              onChange={(e) => setForm({ ...form, workLocation: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">AE DOA (Confirmation Date)</label>
            <input
              type="date"
              value={form.aeDoa}
              onChange={(e) => setForm({ ...form, aeDoa: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">SA Date (Appraisal Date)</label>
            <input
              type="date"
              value={form.saDate}
              onChange={(e) => setForm({ ...form, saDate: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Referral / Source</label>
            <input
              placeholder="Employee / Agency / Direct"
              value={form.referralSource}
              onChange={(e) => setForm({ ...form, referralSource: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">CAT Level</label>
            <input
              placeholder="e.g., L1, M2"
              value={form.catLevel}
              onChange={(e) => setForm({ ...form, catLevel: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">JD ID</label>
            <input
              placeholder="e.g., AEOPS01, AECRM05"
              value={form.jdId}
              onChange={(e) => setForm({ ...form, jdId: e.target.value })}
              className="input-field font-mono"
            />
          </div>
          <div>
            <label className="label-text">Position ID</label>
            <input
              value={form.positionId}
              onChange={(e) => setForm({ ...form, positionId: e.target.value })}
              className="input-field font-mono"
            />
          </div>

          <div>
            <label className="label-text">Appraiser 1</label>
            <input
              value={form.appraiser1}
              onChange={(e) => setForm({ ...form, appraiser1: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Appraiser 2</label>
            <input
              value={form.appraiser2}
              onChange={(e) => setForm({ ...form, appraiser2: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Employment Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="input-field"
            >
              <option value="Active">Active</option>
              <option value="On Notice">On Notice</option>
              <option value="Resigned">Resigned</option>
              <option value="Terminated">Terminated</option>
            </select>
          </div>

          {!isEdit && (
            <div className="sm:col-span-3">
              <label className="label-text">Portal Login Password (Optional — leave blank to email activation link)</label>
              <input
                type="password"
                placeholder="Leave blank to send Employee Account Activation email"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="input-field"
              />
            </div>
          )}

          <div className="sm:col-span-3">
            <label className="label-text">Remarks</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="HR remarks, personal file status..."
              className="input-field"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function EmployeesPage() {
  const { user, branding } = useAuth();
  const toast = useToast();

  const [employees, setEmployees] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('all');
  const [page, setPage] = useState(1);

  const departmentsList = Array.from(
    new Set([
      'Engineering/ Operations',
      'CRM/ Customer Succession',
      'Management',
      ...(branding?.departments || []),
    ])
  );

  const [addOpen, setAddOpen] = useState(false);
  const [newForm, setNewForm] = useState(() => createBlankEmployeeForm(departmentsList[0], user?.name || ''));
  const [detailEmp, setDetailEmp] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [saving, setSaving] = useState(false);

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

  const handleExportMaster = async () => {
    setExporting(true);
    try {
      const params = new URLSearchParams({
        ...(search ? { search } : {}),
        ...(department !== 'all' ? { department } : {}),
      });
      const res = await api.get(`/employees/export?${params.toString()}`, { responseType: 'blob' });
      const blob = new Blob([res.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Alpha_Elevators_EMP_Master_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('EMP Master Excel (.xlsx) exported successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to export EMP Master Excel file.'));
    } finally {
      setExporting(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/employees', newForm);
      toast.success(res.data.message);
      setAddOpen(false);
      setNewForm(createBlankEmployeeForm(departmentsList[0], user?.name || ''));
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
      await api.put(`/employees/${editForm._id}`, editForm);
      toast.success('Employee profile updated.');
      setEditForm(null);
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
        subtitle="Manage Alpha Elevators workforce records, full personal details, and export official EMP Master Excel"
        actions={
          <>
            <button onClick={handleExportMaster} disabled={exporting} className="btn-secondary">
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              {exporting ? 'Exporting...' : 'Export EMP Master (.xlsx)'}
            </button>
            <button
              onClick={() => {
                setNewForm(createBlankEmployeeForm(departmentsList[0], user?.name || ''));
                setAddOpen(true);
              }}
              className="btn-primary"
            >
              <UserPlus className="w-4 h-4" /> Add Employee Record
            </button>
          </>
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
              placeholder="Search Employee ID, Candidate ID, name, email, PAN, Cost Code..."
              className="input-field pl-10"
            />
          </div>
          <select value={department} onChange={(e) => setDepartment(e.target.value)} className="input-field w-auto">
            <option value="all">All Departments</option>
            {departmentsList.map((d) => (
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
                          {e.costCode && (
                            <span className="font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              {e.costCode}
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
                        <p className="text-slate-400">
                          {e.mobile}
                          {e.mobile2 ? ` / ${e.mobile2}` : ''}
                        </p>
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
                            title="View Full Personal & EMP Master Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setEditForm(mapEmployeeToForm(e))}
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

      {/* Create Employee Modal (Full Personal Details Form + EMP Master) */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Employee Record (Personal Details & EMP Master)"
        subtitle="Fill Sections A–D. Every field exports directly into the official EMP Master Excel sheet."
        maxWidth="max-w-4xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <EmployeeFormSections
            form={newForm}
            setForm={setNewForm}
            isEdit={false}
            departments={departmentsList}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setAddOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Creating...' : 'Save Employee Record'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Employee Modal */}
      <Modal
        open={Boolean(editForm)}
        onClose={() => setEditForm(null)}
        title={`Edit Employee — ${editForm?.fullName} (${editForm?.employeeId})`}
        subtitle="Update Personal Details, Emergency Contact, Family Details, or Office / EMP Master fields"
        maxWidth="max-w-4xl"
      >
        {editForm && (
          <form onSubmit={handleUpdate} className="space-y-4">
            <EmployeeFormSections
              form={editForm}
              setForm={setEditForm}
              isEdit={true}
              departments={departmentsList}
            />
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={() => setEditForm(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Saving...' : 'Save All Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* View Full Employee Profile Modal */}
      <Modal
        open={Boolean(detailEmp)}
        onClose={() => setDetailEmp(null)}
        title={`Employee Personal Details — ${detailEmp?.fullName}`}
        subtitle={`Official ID: ${detailEmp?.employeeId}${detailEmp?.candidateIdRef ? ` • Historical Candidate ID: ${detailEmp.candidateIdRef}` : ''}`}
        maxWidth="max-w-4xl"
      >
        {detailEmp && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* A. Personal & Statutory */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="font-bold text-navy-900 text-sm mb-2">A. Personal & Statutory Details</p>
              <p><strong>Full Name:</strong> {detailEmp.fullName}</p>
              <p><strong>DOB / Gender:</strong> {formatDate(detailEmp.dob)} / {detailEmp.gender || '—'}</p>
              <p><strong>Blood Group / Marital:</strong> {detailEmp.bloodGroup || '—'} / {detailEmp.maritalStatus || '—'}</p>
              <p><strong>PAN / Aadhar:</strong> {detailEmp.panNumber || '—'} / {detailEmp.aadharNumber || '—'}</p>
              <p><strong>UAN / PF:</strong> {detailEmp.uanNumber || '—'} / {detailEmp.pfNumber || '—'}</p>
              <p><strong>ESI / Insurance:</strong> {detailEmp.esiNumber || '—'} / {detailEmp.insuranceNumber || '—'}</p>
              <p><strong>Mobile 1 / Official No:</strong> {detailEmp.mobile} / {detailEmp.mobile2 || '—'}</p>
              <p><strong>Personal / Office Email:</strong> {detailEmp.email} / {detailEmp.officeEmail || '—'}</p>
              <p><strong>Education (1 / 2):</strong> {detailEmp.education1 || '—'} / {detailEmp.education2 || '—'}</p>
              <p><strong>Last Company / Prev Exp:</strong> {detailEmp.lastWorkingCompany || '—'} ({detailEmp.prevTotalExp || '—'})</p>
              <p><strong>Present Address:</strong> {detailEmp.currentAddress || '—'}</p>
              <p><strong>Permanent Address:</strong> {detailEmp.permanentAddress || '—'}</p>
            </div>

            {/* D. Office Use & EMP Master */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="font-bold text-navy-900 text-sm mb-2 flex items-center gap-1.5">
                <BadgeCheck className="w-4 h-4 text-teal-600" /> D. Office Use & EMP Master
              </p>
              <p><strong>Employee ID:</strong> {detailEmp.employeeId}</p>
              <p><strong>Designation / Dept:</strong> {detailEmp.designation} ({detailEmp.department})</p>
              <p><strong>DOJ / Emp Type:</strong> {formatDate(detailEmp.dateOfJoining)} / {detailEmp.employmentType}</p>
              <p><strong>Cost Code / CTC:</strong> {detailEmp.costCode || '—'} / {formatINR(detailEmp.salaryDetails?.annualCtc)}</p>
              <p><strong>Reporting To / Approved By:</strong> {detailEmp.reportingManager || '—'} / {detailEmp.approvedByName || detailEmp.onboardingApprovedBy?.name || '—'}</p>
              <p><strong>Appraiser 1 / 2:</strong> {detailEmp.appraiser1 || '—'} / {detailEmp.appraiser2 || '—'}</p>
              <p><strong>JD ID / Position ID / CAT:</strong> {detailEmp.jdId || '—'} / {detailEmp.positionId || '—'} / {detailEmp.catLevel || '—'}</p>
              <p><strong>AE DOA / SA Date:</strong> {formatDate(detailEmp.aeDoa)} / {formatDate(detailEmp.saDate)}</p>
              <p><strong>Location / Referral:</strong> {detailEmp.workLocation || '—'} / {detailEmp.referralSource || '—'}</p>
              <p><strong>Remarks:</strong> {detailEmp.notes || '—'}</p>
            </div>

            {/* B. Emergency Contact */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="font-bold text-navy-900 text-sm mb-2">B. Emergency Contact</p>
              <p><strong>Name:</strong> {detailEmp.emergencyContactName || '—'}</p>
              <p><strong>Number:</strong> {detailEmp.emergencyContactPhone || '—'}</p>
              <p><strong>Relationship:</strong> {detailEmp.emergencyContactRelationship || '—'}</p>
            </div>

            {/* C. Family Details */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="font-bold text-navy-900 text-sm mb-2">C. Family Details</p>
              <p><strong>Spouse:</strong> {detailEmp.spouseName || '—'} (DOB: {formatDate(detailEmp.spouseDob)})</p>
              <p><strong>Anniversary (DOA):</strong> {formatDate(detailEmp.dateOfAnniversary)}</p>
              <p><strong>Kid 1:</strong> {detailEmp.kid1Name || '—'} (DOB: {formatDate(detailEmp.kid1Dob)})</p>
              <p><strong>Kid 2:</strong> {detailEmp.kid2Name || '—'} (DOB: {formatDate(detailEmp.kid2Dob)})</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
