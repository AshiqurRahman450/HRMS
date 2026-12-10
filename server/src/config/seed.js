import { connectDB } from './db.js';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import Agency from '../models/Agency.js';
import Candidate from '../models/Candidate.js';
import Referral from '../models/Referral.js';
import Interview from '../models/Interview.js';
import CandidateStageHistory from '../models/CandidateStageHistory.js';
import OfferLetter from '../models/OfferLetter.js';
import Reminder from '../models/Reminder.js';
import Notification from '../models/Notification.js';
import Counter from '../models/Counter.js';
import { getCompanySettings } from '../services/settingsService.js';
import { ROLES } from './constants.js';
import { normalizeMobile } from '../utils/helpers.js';

export async function seedDatabase({ closeOnDone = false } = {}) {
  await connectDB();
  await getCompanySettings();

  const existingHR = await User.findOne({ email: 'hr@alphaelevators.in' });
  if (existingHR) {
    console.log('[Seed] Initial data already present. Skipping duplicate seeding.');
    if (closeOnDone) process.exit(0);
    return;
  }

  console.log('[Seed] Seeding Alpha Elevators HRMS initial records...');
  const year = new Date().getFullYear();

  // 1. HR Admin User
  const hrUser = await User.create({
    name: 'Jaison Manickam, R',
    email: 'hr@alphaelevators.in',
    passwordHash: await User.hashPassword('AlphaHR@2026'),
    role: ROLES.HR,
    phone: '+91 8015129224',
    designation: 'Manager - Human Resources',
    department: 'Human Resources',
    isActive: true,
    isActivated: true,
  });

  // 2. Sample Existing Employees
  const emp1User = await User.create({
    name: 'Arjun Sundaram',
    email: 'employee@alphaelevators.in',
    passwordHash: await User.hashPassword('AlphaEmp@2026'),
    role: ROLES.EMPLOYEE,
    phone: '9840112233',
    designation: 'Senior Elevator Engineer',
    department: 'Engineering & Design',
    isActive: true,
    isActivated: true,
  });

  const emp1 = await Employee.create({
    employeeId: `AE-EMP-${year}-0001`,
    candidateIdRef: `AE-CAN-${year}-0001`,
    userRef: emp1User._id,
    fullName: 'Arjun Sundaram',
    email: 'employee@alphaelevators.in',
    mobile: '9840112233',
    gender: 'Male',
    permanentAddress: '42, 3rd Main Road, Velachery, Chennai 600042',
    currentAddress: '42, 3rd Main Road, Velachery, Chennai 600042',
    designation: 'Senior Elevator Engineer',
    department: 'Engineering & Design',
    reportingManager: 'Rajeshwar K (VP Engineering)',
    dateOfJoining: new Date(year - 1, 5, 15),
    employmentType: 'Permanent',
    workLocation: 'Chennai',
    salaryDetails: {
      basic: 36000,
      hra: 14400,
      specialAllowance: 14600,
      conveyance: 3000,
      medical: 2000,
      grossMonthly: 70000,
      annualCtc: 840000,
    },
    status: 'Active',
    onboardingApprovedBy: hrUser._id,
    onboardingApprovedAt: new Date(year - 1, 5, 16),
  });
  emp1User.employeeRef = emp1._id;
  await emp1User.save();

  const emp2User = await User.create({
    name: 'Priya Nair',
    email: 'priya.nair@alphaelevators.in',
    passwordHash: await User.hashPassword('AlphaEmp@2026'),
    role: ROLES.EMPLOYEE,
    phone: '9840223344',
    designation: 'Service Operations Lead',
    department: 'Service & Maintenance',
    isActive: true,
    isActivated: true,
  });

  const emp2 = await Employee.create({
    employeeId: `AE-EMP-${year}-0002`,
    candidateIdRef: `AE-CAN-${year}-0002`,
    userRef: emp2User._id,
    fullName: 'Priya Nair',
    email: 'priya.nair@alphaelevators.in',
    mobile: '9840223344',
    gender: 'Female',
    permanentAddress: '18, Lake View Road, Adyar, Chennai 600020',
    currentAddress: '18, Lake View Road, Adyar, Chennai 600020',
    designation: 'Service Operations Lead',
    department: 'Service & Maintenance',
    reportingManager: 'Senthil Murugan',
    dateOfJoining: new Date(year - 1, 8, 1),
    employmentType: 'Permanent',
    workLocation: 'Chennai',
    salaryDetails: {
      basic: 30000,
      hra: 12000,
      specialAllowance: 11000,
      conveyance: 2500,
      medical: 2000,
      grossMonthly: 57500,
      annualCtc: 690000,
    },
    status: 'Active',
    onboardingApprovedBy: hrUser._id,
    onboardingApprovedAt: new Date(year - 1, 8, 2),
  });
  emp2User.employeeRef = emp2._id;
  await emp2User.save();

  await Counter.findOneAndUpdate({ key: `EMPLOYEE_${year}` }, { seq: 2 }, { upsert: true });

  // 3. Recruitment Agencies
  const ag1User = await User.create({
    name: 'Karthik Subramanian',
    email: 'agency@abcrecruitment.in',
    passwordHash: await User.hashPassword('AlphaAgency@2026'),
    role: ROLES.AGENCY,
    phone: '9884100200',
    designation: 'Account Manager',
    department: 'Agency Partner',
    isActive: true,
    isActivated: true,
  });

  const agency1 = await Agency.create({
    agencyCode: 'AE-AG-0001',
    name: 'ABC Recruitment Solutions',
    contactPerson: 'Karthik Subramanian',
    email: 'agency@abcrecruitment.in',
    phone: '9884100200',
    address: '15, Nungambakkam High Road, Chennai 600034',
    city: 'Chennai',
    gstNumber: '33AABCA1234F1Z5',
    commissionTerms: '8.33% of Annual CTC payable post 90 days retention',
    status: 'Active',
    allowSalaryDocumentView: false,
    userRef: ag1User._id,
    createdBy: hrUser._id,
  });
  ag1User.agencyRef = agency1._id;
  await ag1User.save();

  const ag2User = await User.create({
    name: 'Meenakshi Iyer',
    email: 'placements@apexstaffing.in',
    passwordHash: await User.hashPassword('AlphaAgency@2026'),
    role: ROLES.AGENCY,
    phone: '9884200300',
    designation: 'Lead Technical Recruiter',
    department: 'Agency Partner',
    isActive: true,
    isActivated: true,
  });

  const agency2 = await Agency.create({
    agencyCode: 'AE-AG-0002',
    name: 'Apex Technical Staffing',
    contactPerson: 'Meenakshi Iyer',
    email: 'placements@apexstaffing.in',
    phone: '9884200300',
    address: '88, Guindy Industrial Estate, Chennai 600032',
    city: 'Chennai',
    gstNumber: '33AACPA9876E1Z2',
    commissionTerms: '7.5% of Annual CTC for field engineering hires',
    status: 'Active',
    allowSalaryDocumentView: false,
    userRef: ag2User._id,
    createdBy: hrUser._id,
  });
  ag2User.agencyRef = agency2._id;
  await ag2User.save();

  await Counter.findOneAndUpdate({ key: 'AGENCY' }, { seq: 2 }, { upsert: true });

  // 4. Sample Candidates across different sources & pipeline stages
  const today = new Date();
  const inTwoDays = new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000);
  const inTenDays = new Date(today.getTime() + 10 * 24 * 60 * 60 * 1000);
  const twoDaysAgo = new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000);
  const fiveDaysAgo = new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000);
  const tenDaysAgo = new Date(today.getTime() - 10 * 24 * 60 * 60 * 1000);

  // Candidate 1: New Application (NO Candidate ID yet! Ready to test New Application -> Screening)
  const cand1 = await Candidate.create({
    name: 'Vikramaditya Raj',
    mobile: '9840551101',
    normalizedMobile: normalizeMobile('9840551101'),
    email: 'vikram.raj@example.com',
    location: 'Chennai',
    qualification: 'Diploma in Mechanical Engineering',
    experience: 3,
    currentCompany: 'Metro Lift Services',
    currentSalary: 320000,
    expectedSalary: 420000,
    applyingPosition: 'Elevator Installation Technician',
    department: 'Field Operations & Installation',
    source: 'Direct Walk-in',
    applicationDate: today,
    currentStage: 'New Application',
    hrRemarks: 'Walked in at Anna Nagar branch with strong hydraulic lift experience.',
    createdBy: hrUser._id,
  });

  await CandidateStageHistory.create({
    candidateRef: cand1._id,
    previousStage: null,
    newStage: 'New Application',
    updatedBy: hrUser._id,
    updatedByName: hrUser.name,
    updatedByRole: ROLES.HR,
    remarks: 'Direct walk-in application submitted.',
    changedAt: today,
  });

  // Candidate 2: Screening (Has AE-CAN-YYYY-0001) - Agency Sourced
  const cand2 = await Candidate.create({
    candidateId: `AE-CAN-${year}-0001`,
    name: 'Suresh Kumar M',
    mobile: '9840551102',
    normalizedMobile: normalizeMobile('9840551102'),
    email: 'suresh.kumar@example.com',
    location: 'Coimbatore',
    qualification: 'B.E. Electrical & Electronics',
    experience: 5,
    currentCompany: 'Southern Elevators Pvt Ltd',
    currentSalary: 480000,
    expectedSalary: 600000,
    applyingPosition: 'Senior Service Engineer',
    department: 'Service & Maintenance',
    source: 'Agency',
    agencyRef: agency1._id,
    agencyName: agency1.name,
    applicationDate: fiveDaysAgo,
    currentStage: 'Interview Scheduled',
    hrRemarks: 'Strong VVVF drive & PLC troubleshooting skills.',
    createdBy: ag1User._id,
  });

  await CandidateStageHistory.insertMany([
    {
      candidateRef: cand2._id,
      previousStage: null,
      newStage: 'New Application',
      updatedBy: ag1User._id,
      updatedByName: ag1User.name,
      updatedByRole: ROLES.AGENCY,
      remarks: 'Submitted by ABC Recruitment Solutions.',
      changedAt: fiveDaysAgo,
    },
    {
      candidateRef: cand2._id,
      candidateId: cand2.candidateId,
      previousStage: 'New Application',
      newStage: 'Screening',
      updatedBy: hrUser._id,
      updatedByName: hrUser.name,
      updatedByRole: ROLES.HR,
      remarks: `Moved to screening. Generated Candidate ID ${cand2.candidateId}.`,
      changedAt: twoDaysAgo,
    },
    {
      candidateRef: cand2._id,
      candidateId: cand2.candidateId,
      previousStage: 'Screening',
      newStage: 'Interview Scheduled',
      updatedBy: hrUser._id,
      updatedByName: hrUser.name,
      updatedByRole: ROLES.HR,
      remarks: 'Technical interview scheduled with Engineering lead.',
      changedAt: today,
    },
  ]);

  await Interview.create({
    candidateRef: cand2._id,
    candidateId: cand2.candidateId,
    candidateName: cand2.name,
    position: cand2.applyingPosition,
    round: 'Technical Interview',
    roundNumber: 1,
    interviewDate: inTwoDays,
    interviewTime: '11:00 AM',
    mode: 'In-Person',
    locationOrLink: 'Alpha Elevators HQ, Anna Nagar East, Chennai',
    interviewerName: 'Arjun Sundaram',
    interviewerDesignation: 'Senior Elevator Engineer',
    remarks: 'Focus on traction motors, safety gear, and AMC troubleshooting.',
    result: 'Pending',
    scheduledBy: hrUser._id,
  });

  // Candidate 3: Selected (Employee Referral) - Ready for Offer Letter Approval!
  const cand3 = await Candidate.create({
    candidateId: `AE-CAN-${year}-0002`,
    name: 'Deepak Venkatraman',
    mobile: '9840551103',
    normalizedMobile: normalizeMobile('9840551103'),
    email: 'deepak.v@example.com',
    location: 'Chennai',
    qualification: 'B.Tech Mechanical Engineering',
    experience: 4,
    currentCompany: 'Apex Vertical Mobility',
    currentSalary: 450000,
    expectedSalary: 580000,
    applyingPosition: 'Quality & Safety Inspector',
    department: 'Quality & Safety',
    source: 'Employee Referral',
    referredByEmployeeRef: emp1._id,
    referredByUserRef: emp1User._id,
    referredByName: emp1.fullName,
    applicationDate: tenDaysAgo,
    currentStage: 'Selected',
    hrRemarks: 'Cleared Technical and Management rounds with 4.7/5 rating.',
    createdBy: emp1User._id,
  });

  await Referral.create({
    candidateRef: cand3._id,
    employeeRef: emp1._id,
    referredByUserRef: emp1User._id,
    referredByName: emp1.fullName,
    candidateName: cand3.name,
    candidateId: cand3.candidateId,
    candidateEmail: cand3.email,
    candidateMobile: cand3.mobile,
    applyingPosition: cand3.applyingPosition,
    department: cand3.department,
    currentStage: 'Selected',
    rewardEligible: false,
    rewardAmount: 10000,
    rewardStatus: 'Pending',
  });

  await CandidateStageHistory.insertMany([
    {
      candidateRef: cand3._id,
      previousStage: null,
      newStage: 'New Application',
      updatedBy: emp1User._id,
      updatedByName: emp1User.name,
      updatedByRole: ROLES.EMPLOYEE,
      remarks: 'Referred by Arjun Sundaram.',
      changedAt: tenDaysAgo,
    },
    {
      candidateRef: cand3._id,
      candidateId: cand3.candidateId,
      previousStage: 'New Application',
      newStage: 'Screening',
      updatedBy: hrUser._id,
      updatedByName: hrUser.name,
      updatedByRole: ROLES.HR,
      remarks: `Candidate ID ${cand3.candidateId} assigned.`,
      changedAt: fiveDaysAgo,
    },
    {
      candidateRef: cand3._id,
      candidateId: cand3.candidateId,
      previousStage: 'Management Interview',
      newStage: 'Selected',
      updatedBy: hrUser._id,
      updatedByName: hrUser.name,
      updatedByRole: ROLES.HR,
      remarks: 'Selected by panel. Offer letter workflow initiated.',
      changedAt: twoDaysAgo,
    },
  ]);

  await Interview.create({
    candidateRef: cand3._id,
    candidateId: cand3.candidateId,
    candidateName: cand3.name,
    position: cand3.applyingPosition,
    round: 'Management Interview',
    roundNumber: 2,
    interviewDate: fiveDaysAgo,
    interviewTime: '03:00 PM',
    mode: 'Video Call',
    locationOrLink: 'https://meet.google.com/alpha-elevators-panel',
    interviewerName: 'Rajeshwar K',
    interviewerDesignation: 'VP Engineering',
    remarks: 'Excellent grasp of IS 14665 elevator safety standards.',
    technicalRating: 5,
    communicationRating: 4.5,
    overallRating: 4.8,
    result: 'Selected',
    scheduledBy: hrUser._id,
    updatedBy: hrUser._id,
  });

  // Candidate 4: Joining Pending (Agency Sourced) - Joining in 2 days -> triggers 2-day Joining Reminder!
  const cand4 = await Candidate.create({
    candidateId: `AE-CAN-${year}-0003`,
    name: 'Mudassir Sharieff, A',
    mobile: '9840551104',
    normalizedMobile: normalizeMobile('9840551104'),
    email: 'mudassir.sharieff@example.com',
    location: 'Chennai',
    qualification: 'ITI Electrical & Lift Mechanics',
    experience: 4,
    currentCompany: 'Kone Partner Network',
    currentSalary: 300000,
    expectedSalary: 390000,
    applyingPosition: 'Technician',
    department: 'Field Operations & Installation',
    source: 'Agency',
    agencyRef: agency1._id,
    agencyName: agency1.name,
    applicationDate: tenDaysAgo,
    currentStage: 'Joining Pending',
    joiningDate: inTwoDays,
    joiningStatus: 'Pending',
    hrRemarks: 'Offer accepted. Due to join in 2 days — verification required.',
    createdBy: ag1User._id,
  });

  const offer4 = await OfferLetter.create({
    offerNumber: `AE:HRD:OL:${year}:0001`,
    candidateRef: cand4._id,
    candidateId: cand4.candidateId,
    candidateName: cand4.name,
    candidateSalutation: 'Mr.',
    candidateEmail: cand4.email,
    designation: 'Technician',
    department: cand4.department,
    jobLocation: 'Chennai',
    interviewDate: tenDaysAgo,
    offerDate: fiveDaysAgo,
    dateOfJoining: inTwoDays,
    acceptanceDeadline: twoDaysAgo,
    employmentType: 'Permanent',
    probationPeriod: '6 Months',
    salaryStructure: {
      basic: 16000,
      hra: 6400,
      specialAllowance: 6600,
      conveyance: 2000,
      medical: 1500,
      pfEmployer: 1800,
      pfEmployee: 1800,
      professionalTax: 200,
      grossMonthly: 32500,
      netMonthly: 30500,
      annualCtc: 390000,
    },
    ctc: 390000,
    status: 'Accepted',
    approvedBy: hrUser._id,
    approvedAt: fiveDaysAgo,
    emailDeliveryStatus: 'Sent',
    emailSentAt: fiveDaysAgo,
    candidateAcceptedAt: twoDaysAgo,
    createdBy: hrUser._id,
  });

  await Counter.findOneAndUpdate({ key: `OFFER_${year}` }, { seq: 1 }, { upsert: true });

  const reminderDate4 = new Date(inTwoDays.getTime() - 2 * 24 * 60 * 60 * 1000);
  await Reminder.create({
    uniqueKey: `JOINING_2_DAY_${cand4._id}_${inTwoDays.toISOString().slice(0, 10)}`,
    type: 'JOINING_2_DAY',
    candidateRef: cand4._id,
    candidateId: cand4.candidateId,
    candidateName: cand4.name,
    offerLetterRef: offer4._id,
    joiningDate: inTwoDays,
    scheduledFor: reminderDate4,
    status: 'Sent',
    sentAt: today,
    hrAction: 'None',
    executionHistory: [
      {
        executedAt: today,
        outcome: 'Sent',
        message: `Joining verification required: Candidate ${cand4.name} – ${cand4.candidateId} is scheduled to join in two days.`,
      },
    ],
  });

  await CandidateStageHistory.insertMany([
    {
      candidateRef: cand4._id,
      previousStage: null,
      newStage: 'New Application',
      updatedBy: ag1User._id,
      updatedByName: ag1User.name,
      updatedByRole: ROLES.AGENCY,
      remarks: 'Submitted by ABC Recruitment Solutions.',
      changedAt: tenDaysAgo,
    },
    {
      candidateRef: cand4._id,
      candidateId: cand4.candidateId,
      previousStage: 'New Application',
      newStage: 'Screening',
      updatedBy: hrUser._id,
      updatedByName: hrUser.name,
      updatedByRole: ROLES.HR,
      remarks: `Candidate ID ${cand4.candidateId} generated.`,
      changedAt: fiveDaysAgo,
    },
    {
      candidateRef: cand4._id,
      candidateId: cand4.candidateId,
      previousStage: 'Offer Accepted',
      newStage: 'Joining Pending',
      updatedBy: hrUser._id,
      updatedByName: hrUser.name,
      updatedByRole: ROLES.HR,
      remarks: 'Offer accepted by candidate; joining scheduled.',
      changedAt: twoDaysAgo,
    },
  ]);

  // Candidate 5: Joined (Agency 2) - Ready to initiate Digital Onboarding & Convert to Employee!
  const cand5 = await Candidate.create({
    candidateId: `AE-CAN-${year}-0004`,
    name: 'Kavitha Ramesh',
    mobile: '9840551105',
    normalizedMobile: normalizeMobile('9840551105'),
    email: 'kavitha.ramesh@example.com',
    location: 'Chennai',
    qualification: 'MBA Sales & Operations',
    experience: 6,
    currentCompany: 'Skyline Elevators India',
    currentSalary: 620000,
    expectedSalary: 750000,
    applyingPosition: 'Sales Manager - Commercial Lifts',
    department: 'Sales & Business Development',
    source: 'Agency',
    agencyRef: agency2._id,
    agencyName: agency2.name,
    applicationDate: tenDaysAgo,
    currentStage: 'Joined',
    joiningDate: today,
    joiningStatus: 'Joined',
    actualJoinedAt: today,
    hrRemarks: 'Reported at Chennai HQ at 9:15 AM. Ready for digital onboarding.',
    createdBy: ag2User._id,
  });

  await CandidateStageHistory.create({
    candidateRef: cand5._id,
    candidateId: cand5.candidateId,
    previousStage: 'Joining Pending',
    newStage: 'Joined',
    updatedBy: hrUser._id,
    updatedByName: hrUser.name,
    updatedByRole: ROLES.HR,
    remarks: 'Candidate joined on schedule. Ready to initiate onboarding.',
    changedAt: today,
  });

  // Candidate 6: Shortlisted (Employee Referral by Priya)
  const cand6 = await Candidate.create({
    candidateId: `AE-CAN-${year}-0005`,
    name: 'Karthikeyan Selvam',
    mobile: '9840551106',
    normalizedMobile: normalizeMobile('9840551106'),
    email: 'karthikeyan.s@example.com',
    location: 'Madurai',
    qualification: 'B.E. Mechanical',
    experience: 3,
    currentCompany: 'Madurai Lift Tech',
    currentSalary: 350000,
    expectedSalary: 450000,
    applyingPosition: 'Maintenance Engineer',
    department: 'Service & Maintenance',
    source: 'Employee Referral',
    referredByEmployeeRef: emp2._id,
    referredByUserRef: emp2User._id,
    referredByName: emp2.fullName,
    applicationDate: fiveDaysAgo,
    currentStage: 'Shortlisted',
    hrRemarks: 'Good AMC field background. Next step: schedule technical interview.',
    createdBy: emp2User._id,
  });

  await Referral.create({
    candidateRef: cand6._id,
    employeeRef: emp2._id,
    referredByUserRef: emp2User._id,
    referredByName: emp2.fullName,
    candidateName: cand6.name,
    candidateId: cand6.candidateId,
    candidateEmail: cand6.email,
    candidateMobile: cand6.mobile,
    applyingPosition: cand6.applyingPosition,
    department: cand6.department,
    currentStage: 'Shortlisted',
    rewardAmount: 10000,
    rewardStatus: 'Not Eligible',
  });

  await Counter.findOneAndUpdate({ key: `CANDIDATE_${year}` }, { seq: 5 }, { upsert: true });

  // Seed Notifications
  await Notification.insertMany([
    {
      recipientUserRef: hrUser._id,
      recipientRole: ROLES.HR,
      title: 'Joining Verification Required (2 Days Left)',
      message: `Joining verification required: Candidate ${cand4.name} – ${cand4.candidateId} is scheduled to join in two days. Please contact the candidate and confirm joining.`,
      type: 'joining_reminder',
      relatedCandidateRef: cand4._id,
      actionUrl: '/hr/joining-reminders',
    },
    {
      recipientUserRef: hrUser._id,
      recipientRole: ROLES.HR,
      title: 'New Direct Walk-in Application',
      message: `${cand1.name} applied for ${cand1.applyingPosition} via Direct Walk-in and awaits screening.`,
      type: 'new_candidate',
      relatedCandidateRef: cand1._id,
      actionUrl: `/hr/candidates/${cand1._id}`,
    },
    {
      recipientUserRef: ag1User._id,
      recipientRole: ROLES.AGENCY,
      title: 'Candidate Selected & Offer Released',
      message: `Your submitted candidate ${cand4.name} has been selected by Alpha Elevators. The offer letter has been sent to the candidate's registered email address.`,
      type: 'offer_sent',
      relatedCandidateRef: cand4._id,
      actionUrl: '/agency/candidates',
    },
    {
      recipientUserRef: emp1User._id,
      recipientRole: ROLES.EMPLOYEE,
      title: 'Referred Candidate Selected!',
      message: `Great news! Your referred candidate ${cand3.name} (${cand3.candidateId}) has been Selected for ${cand3.applyingPosition}.`,
      type: 'candidate_selected',
      relatedCandidateRef: cand3._id,
      actionUrl: '/employee/referrals',
    },
  ]);

  console.log('[Seed] Alpha Elevators HRMS seeded successfully!');
  console.log('  HR Login:       hr@alphaelevators.in / AlphaHR@2026');
  console.log('  Employee Login: employee@alphaelevators.in / AlphaEmp@2026');
  console.log('  Agency Login:   agency@abcrecruitment.in / AlphaAgency@2026');

  if (closeOnDone) process.exit(0);
}

// Allow running directly via `npm run seed`
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  seedDatabase({ closeOnDone: true }).catch((err) => {
    console.error('[Seed] Error:', err);
    process.exit(1);
  });
}
