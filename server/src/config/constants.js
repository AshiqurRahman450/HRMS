export const ROLES = {
  HR: 'hr',
  EMPLOYEE: 'employee',
  AGENCY: 'agency',
};

export const CANDIDATE_SOURCES = [
  'Agency',
  'Employee Referral',
  'Direct Walk-in',
];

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

export const INTERVIEW_ROUNDS = [
  'Screening Call',
  'Technical Interview',
  'Technical Interview - Round 2',
  'HR Interview',
  'Management Interview',
  'Final Round',
];

export const INTERVIEW_MODES = ['In-Person', 'Video Call', 'Phone'];

export const INTERVIEW_RESULTS = [
  'Pending',
  'Selected',
  'Rejected',
  'On Hold',
  'Next Round',
];

export const OFFER_STATUSES = [
  'Draft',
  'Pending Approval',
  'Approved',
  'Sent',
  'Accepted',
  'Declined',
  'Revoked',
];

export const JOINING_STATUSES = [
  'Pending',
  'Confirmed',
  'Not Confirmed',
  'Postponed',
  'Not Joining',
  'Joined',
];

export const REMINDER_HR_ACTIONS = [
  'None',
  'Confirm Joining',
  'Joining Not Confirmed',
  'Candidate Requested Postponement',
  'Candidate Not Joining',
  'Reschedule Joining Date',
];

export const ONBOARDING_STATUSES = [
  'Not Started',
  'Link Sent',
  'In Progress',
  'Submitted',
  'Under Verification',
  'Changes Requested',
  'Approved',
  'Completed',
];

export const DEFAULT_DEPARTMENTS = [
  'Engineering/ Operations',
  'CRM/ Customer Succession',
  'Sales / Business Development',
  'Engineering / Design',
  'Field Operations & Installation',
  'Service & Maintenance',
  'Engineering & Design',
  'Quality & Safety',
  'Sales & Business Development',
  'Human Resources',
  'Finance & Accounts',
  'Supply Chain & Logistics',
  'Administration',
];

export const DEFAULT_ONBOARDING_DOCUMENTS = [
  { docType: 'aadhaar', label: 'Aadhaar Card', required: true, description: 'Front and back copy of Aadhaar card' },
  { docType: 'pan', label: 'PAN Card', required: true, description: 'Clear copy of Permanent Account Number card' },
  { docType: 'photo', label: 'Passport-size Photograph', required: true, description: 'Recent color passport-size photograph' },
  { docType: 'education', label: 'Educational Certificates', required: true, description: 'All qualifications starting from SSLC / Class X' },
  { docType: 'previous_employment', label: 'Previous Employment Documents', required: false, description: 'Relieving order, service certificate, last drawn payslip' },
  { docType: 'bank_details', label: 'Bank Account Details Proof', required: true, description: 'Bank Passbook copy or Cancelled Cheque Leaf' },
  { docType: 'medical_fitness', label: 'Medical Fitness Certificate', required: false, description: 'Original medical fitness certificate (not older than 60 days)' },
  { docType: 'passport', label: 'Passport Copy', required: false, description: 'Valid passport copy if available' },
];

export const DEFAULT_OFFER_CHECKLIST = [
  'Offer letter issued by Alpha Elevators',
  'Relieving order & Service certificate of the last employer',
  'Last drawn pay slip / salary certificate',
  'Service certificates / Relieving order from all the previous employers',
  'All educational qualifications starting from SSLC / Class X',
  'Professional memberships / Training certifications if any',
  'Original Medical Fitness Certificate from any registered medical practitioner - General Health (Certificate not to be older than 60 days prior to the date of joining)',
  'Bank Passbook copy/ Cancelled Cheque Leaf',
  'Passport',
  'PAN card',
  'Three passport size and two stamp size photographs',
  'One stamp size photographs of the spouse and upto two children (if applicable)',
];

export const DEFAULT_OFFER_IMPORTANT_NOTES = [
  '1. All the above documents are to be produced compulsorily on the date of joining.',
  '2. Originals and photocopies of all documents should be brought on the date of joining. Originals will be returned back immediately after verification by HR.',
  '3. Reporting Time - Before 9.30 AM / Contact - HR',
];

export const DEFAULT_OFFER_TERMS = [
  'Notwithstanding anything contained above, the Management of Alpha Elevators is entitled to recall/rescind the offer of employment in the event the Management is not satisfied with the credentials/ certificates produced including but not limited to any fabricated documents produced therein.',
  'You will be governed by the rules and regulations and the standard procedures of Alpha Elevators India.',
];

export const DEFAULT_EMAIL_TEMPLATES = [
  {
    key: 'application_acknowledgement',
    name: 'Candidate Application Acknowledgement',
    subject: 'Application Received – Alpha Elevators ({{position}})',
    body: `<p>Dear {{candidateName}},</p>
<p>Thank you for applying for the position of <strong>{{position}}</strong> ({{department}}) at <strong>ALPHA ELEVATORS</strong>.</p>
<p>Our Human Resources team has received your application and will review your profile carefully. If your qualifications align with our requirements, we will reach out to you regarding the next steps.</p>
<p>Best regards,<br/><strong>Human Resources Team</strong><br/>Alpha Elevators</p>`,
    variables: ['candidateName', 'position', 'department', 'applicationDate'],
  },
  {
    key: 'interview_invitation',
    name: 'Interview Invitation',
    subject: 'Interview Invitation – {{position}} at Alpha Elevators ({{round}})',
    body: `<p>Dear {{candidateName}},</p>
<p>We are pleased to invite you for the <strong>{{round}}</strong> for the position of <strong>{{position}}</strong> at <strong>ALPHA ELEVATORS</strong>.</p>
<ul>
  <li><strong>Candidate ID:</strong> {{candidateId}}</li>
  <li><strong>Date:</strong> {{interviewDate}}</li>
  <li><strong>Time:</strong> {{interviewTime}}</li>
  <li><strong>Mode:</strong> {{mode}}</li>
  <li><strong>Location / Meeting Link:</strong> {{locationOrLink}}</li>
  <li><strong>Interviewer:</strong> {{interviewerName}} ({{interviewerDesignation}})</li>
</ul>
<p>Please be available 10 minutes prior to the scheduled time. Reply to this email if you have any questions.</p>
<p>Best wishes,<br/><strong>Human Resources Team</strong><br/>Alpha Elevators</p>`,
    variables: ['candidateName', 'candidateId', 'position', 'round', 'interviewDate', 'interviewTime', 'mode', 'locationOrLink', 'interviewerName', 'interviewerDesignation'],
  },
  {
    key: 'interview_rescheduling',
    name: 'Interview Rescheduling',
    subject: 'Interview Rescheduled – {{position}} at Alpha Elevators ({{round}})',
    body: `<p>Dear {{candidateName}},</p>
<p>Please note that your <strong>{{round}}</strong> for the position of <strong>{{position}}</strong> at <strong>ALPHA ELEVATORS</strong> has been rescheduled.</p>
<ul>
  <li><strong>Candidate ID:</strong> {{candidateId}}</li>
  <li><strong>New Date:</strong> {{interviewDate}}</li>
  <li><strong>New Time:</strong> {{interviewTime}}</li>
  <li><strong>Mode:</strong> {{mode}}</li>
  <li><strong>Location / Meeting Link:</strong> {{locationOrLink}}</li>
</ul>
<p>We apologize for any inconvenience and look forward to speaking with you.</p>
<p>Best regards,<br/><strong>Human Resources Team</strong><br/>Alpha Elevators</p>`,
    variables: ['candidateName', 'candidateId', 'position', 'round', 'interviewDate', 'interviewTime', 'mode', 'locationOrLink'],
  },
  {
    key: 'selection_notification',
    name: 'Selection Notification',
    subject: 'Congratulations! Selection Update – Alpha Elevators',
    body: `<p>Dear {{recipientName}},</p>
<p>We are delighted to inform you that <strong>{{candidateName}}</strong> ({{candidateId}}) has been <strong>Selected</strong> for the position of <strong>{{position}}</strong> at <strong>ALPHA ELEVATORS</strong>.</p>
<p>{{customMessage}}</p>
<p>Best regards,<br/><strong>Human Resources Team</strong><br/>Alpha Elevators</p>`,
    variables: ['recipientName', 'candidateName', 'candidateId', 'position', 'customMessage'],
  },
  {
    key: 'offer_letter',
    name: 'Offer Letter Email',
    subject: 'Job Offer – Alpha Elevators',
    body: `<p>Dear {{candidateName}},</p>
<p>Congratulations! Following your recent discussions with our team, we are pleased to offer you the position of <strong>{{designation}}</strong> ({{department}}) at <strong>ALPHA ELEVATORS</strong>, located at <strong>{{jobLocation}}</strong>.</p>
<p>Please find your formal Offer Letter (Ref: <strong>{{offerNumber}}</strong>, Candidate ID: <strong>{{candidateId}}</strong>) attached as a PDF document to this email.</p>
<p><strong>Key Offer Summary:</strong></p>
<ul>
  <li><strong>Designation:</strong> {{designation}}</li>
  <li><strong>Employment Type:</strong> {{employmentType}}</li>
  <li><strong>Date of Joining:</strong> {{dateOfJoining}}</li>
  <li><strong>Probation Period:</strong> {{probationPeriod}}</li>
  <li><strong>Annual CTC:</strong> {{ctc}}</li>
</ul>
<p><strong>Next Steps:</strong></p>
<ol>
  <li>Carefully review the attached Offer Letter and the list of mandatory joining documents on Page 2.</li>
  <li>Sign and return your acceptance on or before <strong>{{acceptanceDeadline}}</strong>.</li>
  <li>Keep all required original documents and photocopies ready for verification on your Date of Joining.</li>
</ol>
<p>We are excited to welcome you to the Alpha Elevators family!</p>
<p>Warm regards,<br/><strong>{{signatoryName}}</strong><br/>{{signatoryDesignation}}<br/>ALPHA ELEVATORS</p>`,
    variables: ['candidateName', 'candidateId', 'offerNumber', 'designation', 'department', 'jobLocation', 'employmentType', 'dateOfJoining', 'probationPeriod', 'ctc', 'acceptanceDeadline', 'signatoryName', 'signatoryDesignation'],
  },
  {
    key: 'offer_acceptance',
    name: 'Offer Acceptance Acknowledgement',
    subject: 'Offer Acceptance Confirmed – Welcome to Alpha Elevators',
    body: `<p>Dear {{candidateName}},</p>
<p>We have received and recorded your acceptance of the offer for the position of <strong>{{designation}}</strong> at <strong>ALPHA ELEVATORS</strong>.</p>
<p>Your confirmed Date of Joining is <strong>{{dateOfJoining}}</strong>. Our HR team will contact you two days prior to your joining date to confirm arrival logistics and reporting instructions.</p>
<p>We look forward to welcoming you on board!</p>
<p>Best regards,<br/><strong>Human Resources Team</strong><br/>Alpha Elevators</p>`,
    variables: ['candidateName', 'candidateId', 'designation', 'dateOfJoining'],
  },
  {
    key: 'joining_reminder',
    name: 'Joining Reminder (2 Days Prior)',
    subject: 'Joining Verification Required: {{candidateName}} ({{candidateId}}) – Joins in 2 Days',
    body: `<p>Dear HR Team,</p>
<p><strong>Joining verification required:</strong> Candidate <strong>{{candidateName}} – {{candidateId}}</strong> is scheduled to join in two days on <strong>{{joiningDate}}</strong> for the role of <strong>{{designation}}</strong>.</p>
<p>Please contact the candidate ({{mobile}} / {{email}}) to confirm joining and update the status in the Alpha Elevators HRMS portal.</p>
<p>Regards,<br/><strong>Alpha Elevators HRMS Automation</strong></p>`,
    variables: ['candidateName', 'candidateId', 'designation', 'joiningDate', 'mobile', 'email'],
  },
  {
    key: 'onboarding_link',
    name: 'Digital Onboarding Link',
    subject: 'Complete Your Digital Onboarding – Alpha Elevators',
    body: `<p>Dear {{candidateName}},</p>
<p>Welcome to <strong>ALPHA ELEVATORS</strong>! Please complete your digital employee onboarding form and upload the required verification documents using the secure link below:</p>
<p><a href="{{onboardingUrl}}" style="display:inline-block;padding:12px 24px;background:#0F2942;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:bold;">Open Onboarding Form</a></p>
<p>Or copy this link: {{onboardingUrl}}</p>
<p><em>Note: This secure link expires on {{expiresAt}}.</em></p>
<p>Best regards,<br/><strong>Human Resources Team</strong><br/>Alpha Elevators</p>`,
    variables: ['candidateName', 'candidateId', 'onboardingUrl', 'expiresAt'],
  },
  {
    key: 'employee_activation',
    name: 'Employee Account Activation',
    subject: 'Welcome to Alpha Elevators! Activate Your Employee Portal ({{employeeId}})',
    body: `<p>Dear {{employeeName}},</p>
<p>Congratulations! Your onboarding at <strong>ALPHA ELEVATORS</strong> has been approved and your official Employee Profile has been created.</p>
<ul>
  <li><strong>Employee ID:</strong> {{employeeId}}</li>
  <li><strong>Historical Candidate ID:</strong> {{candidateId}}</li>
  <li><strong>Designation:</strong> {{designation}}</li>
  <li><strong>Department:</strong> {{department}}</li>
  <li><strong>Login Email:</strong> {{email}}</li>
</ul>
<p>Please click the button below to activate your Employee Portal account and set your password:</p>
<p><a href="{{activationUrl}}" style="display:inline-block;padding:12px 24px;background:#0F2942;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:bold;">Activate Employee Account</a></p>
<p>Or copy this link: {{activationUrl}}</p>
<p>Welcome aboard!<br/><strong>Human Resources Team</strong><br/>Alpha Elevators</p>`,
    variables: ['employeeName', 'employeeId', 'candidateId', 'designation', 'department', 'email', 'activationUrl'],
  },
];
