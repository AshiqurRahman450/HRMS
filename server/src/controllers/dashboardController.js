import Candidate from '../models/Candidate.js';
import Employee from '../models/Employee.js';
import Agency from '../models/Agency.js';
import MagazineIssue from '../models/MagazineIssue.js';
import Interview from '../models/Interview.js';
import OfferLetter from '../models/OfferLetter.js';
import Onboarding from '../models/Onboarding.js';
import Reminder from '../models/Reminder.js';
import Referral from '../models/Referral.js';
import { PIPELINE_STAGES, ROLES } from '../config/constants.js';
import { asyncHandler, AppError } from '../utils/helpers.js';
import { getCompanySettings } from '../services/settingsService.js';

export const getHRDashboard = asyncHandler(async (_req, res) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    totalCandidates,
    newApplications,
    screening,
    interviewsScheduled,
    selectedCandidates,
    offersSent,
    joiningPending,
    employeesJoined,
    onboardingPending,
    totalEmployees,
    activeAgencies,
    stageAgg,
    sourceAgg,
    deptAgg,
    agencyAgg,
    referralAgg,
    monthlyAgg,
    awaitingScreening,
    upcomingInterviews,
    offersAwaitingApproval,
    joiningReminders,
    pendingOnboardingForms,
    docsAwaitingVerification,
  ] = await Promise.all([
    Candidate.countDocuments(),
    Candidate.countDocuments({ currentStage: 'New Application' }),
    Candidate.countDocuments({ currentStage: 'Screening' }),
    Candidate.countDocuments({
      currentStage: { $in: ['Interview Scheduled', 'Technical Interview', 'HR Interview', 'Management Interview'] },
    }),
    Candidate.countDocuments({ currentStage: 'Selected' }),
    OfferLetter.countDocuments({ status: { $in: ['Sent', 'Accepted'] } }),
    Candidate.countDocuments({ currentStage: 'Joining Pending' }),
    Candidate.countDocuments({ currentStage: { $in: ['Joined', 'Onboarding Completed'] } }),
    Onboarding.countDocuments({ status: { $nin: ['Completed'] } }),
    Employee.countDocuments({ status: 'Active' }),
    Agency.countDocuments({ status: 'Active' }),

    // Pipeline stage counts
    Candidate.aggregate([{ $group: { _id: '$currentStage', count: { $sum: 1 } } }]),

    // Source distribution
    Candidate.aggregate([{ $group: { _id: '$source', count: { $sum: 1 } } }]),

    // Department-wise hiring
    Candidate.aggregate([
      {
        $group: {
          _id: '$department',
          total: { $sum: 1 },
          selected: {
            $sum: {
              $cond: [
                {
                  $in: [
                    '$currentStage',
                    ['Selected', 'Offer Letter Generated', 'Offer Accepted', 'Joining Pending', 'Joined', 'Onboarding Completed'],
                  ],
                },
                1,
                0,
              ],
            },
          },
          joined: {
            $sum: { $cond: [{ $in: ['$currentStage', ['Joined', 'Onboarding Completed']] }, 1, 0] },
          },
        },
      },
      { $sort: { total: -1 } },
    ]),

    // Agency-wise recruitment
    Candidate.aggregate([
      { $match: { source: 'Agency', agencyName: { $ne: '' } } },
      {
        $group: {
          _id: '$agencyName',
          submitted: { $sum: 1 },
          selected: {
            $sum: {
              $cond: [
                {
                  $in: [
                    '$currentStage',
                    ['Selected', 'Offer Letter Generated', 'Offer Accepted', 'Joining Pending', 'Joined', 'Onboarding Completed'],
                  ],
                },
                1,
                0,
              ],
            },
          },
          joined: {
            $sum: { $cond: [{ $in: ['$currentStage', ['Joined', 'Onboarding Completed']] }, 1, 0] },
          },
        },
      },
      { $sort: { submitted: -1 } },
    ]),

    // Employee referral performance
    Referral.aggregate([
      {
        $group: {
          _id: '$referredByName',
          referrals: { $sum: 1 },
          selected: {
            $sum: {
              $cond: [
                {
                  $in: [
                    '$currentStage',
                    ['Selected', 'Offer Letter Generated', 'Offer Accepted', 'Joining Pending', 'Joined', 'Onboarding Completed'],
                  ],
                },
                1,
                0,
              ],
            },
          },
          joined: {
            $sum: { $cond: [{ $in: ['$currentStage', ['Joined', 'Onboarding Completed']] }, 1, 0] },
          },
        },
      },
      { $sort: { referrals: -1 } },
      { $limit: 8 },
    ]),

    // Monthly recruitment (last 6 months)
    Candidate.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$applicationDate' },
            month: { $month: '$applicationDate' },
          },
          applications: { $sum: 1 },
          selected: {
            $sum: {
              $cond: [
                {
                  $in: [
                    '$currentStage',
                    ['Selected', 'Offer Letter Generated', 'Offer Accepted', 'Joining Pending', 'Joined', 'Onboarding Completed'],
                  ],
                },
                1,
                0,
              ],
            },
          },
          joined: {
            $sum: { $cond: [{ $in: ['$currentStage', ['Joined', 'Onboarding Completed']] }, 1, 0] },
          },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),

    // Pending actions queues
    Candidate.find({ currentStage: 'New Application' })
      .sort({ applicationDate: -1 })
      .limit(6)
      .select('name applyingPosition department source agencyName referredByName applicationDate'),
    Interview.find({ interviewDate: { $gte: startOfToday }, result: 'Pending' })
      .sort({ interviewDate: 1 })
      .limit(6)
      .select('candidateRef candidateId candidateName position round interviewDate interviewTime mode interviewerName'),
    OfferLetter.find({ status: { $in: ['Draft', 'Pending Approval'] } })
      .sort({ createdAt: -1 })
      .limit(6)
      .select('offerNumber candidateRef candidateId candidateName designation dateOfJoining ctc status'),
    Reminder.find({ status: { $in: ['Scheduled', 'Sent'] }, hrAction: 'None' })
      .sort({ joiningDate: 1 })
      .limit(6)
      .select('candidateRef candidateId candidateName joiningDate scheduledFor status'),
    Onboarding.find({ status: { $in: ['Link Sent', 'In Progress', 'Changes Requested'] } })
      .sort({ createdAt: -1 })
      .limit(6)
      .select('candidateRef candidateId personalInfo.fullName status progressPercentage tokenExpiresAt'),
    Onboarding.find({ status: { $in: ['Submitted', 'Under Verification'] } })
      .sort({ submittedAt: -1 })
      .limit(6)
      .select('candidateRef candidateId personalInfo.fullName status submittedAt documents'),
  ]);

  // Build ordered 14-stage pipeline analytics
  const stageMap = new Map(stageAgg.map((s) => [s._id, s.count]));
  const pipelineAnalytics = PIPELINE_STAGES.map((stage) => ({
    stage,
    shortLabel: stage.replace(' Interview', '').replace(' Letter Generated', ' Gen.'),
    count: stageMap.get(stage) || 0,
  }));

  // Build funnel conversion rates
  const screenedCount =
    totalCandidates - (stageMap.get('New Application') || 0);
  const interviewedCount = [
    'Interview Scheduled',
    'Technical Interview',
    'HR Interview',
    'Management Interview',
    'Selected',
    'Offer Letter Generated',
    'Offer Accepted',
    'Joining Pending',
    'Joined',
    'Onboarding Completed',
  ].reduce((sum, s) => sum + (stageMap.get(s) || 0), 0);

  const selectedPlusCount = [
    'Selected',
    'Offer Letter Generated',
    'Offer Accepted',
    'Joining Pending',
    'Joined',
    'Onboarding Completed',
  ].reduce((sum, s) => sum + (stageMap.get(s) || 0), 0);

  const joinedPlusCount =
    (stageMap.get('Joined') || 0) + (stageMap.get('Onboarding Completed') || 0);

  const pct = (n, d) => (d > 0 ? Math.round((n / d) * 100) : 0);

  const selectionConversion = [
    { step: 'Applied', count: totalCandidates, rate: 100 },
    { step: 'Screened', count: screenedCount, rate: pct(screenedCount, totalCandidates) },
    { step: 'Interviewed', count: interviewedCount, rate: pct(interviewedCount, totalCandidates) },
    { step: 'Selected', count: selectedPlusCount, rate: pct(selectedPlusCount, totalCandidates) },
    { step: 'Joined', count: joinedPlusCount, rate: pct(joinedPlusCount, totalCandidates) },
  ];

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyRecruitment = monthlyAgg.map((m) => ({
    month: `${monthNames[(m._id.month || 1) - 1]} ${m._id.year}`,
    applications: m.applications,
    selected: m.selected,
    joined: m.joined,
  }));

  res.json({
    success: true,
    data: {
      stats: {
        totalCandidates,
        newApplications,
        screening,
        interviewsScheduled,
        selectedCandidates,
        offersSent,
        joiningPending,
        employeesJoined,
        onboardingPending,
        totalEmployees,
        activeAgencies,
      },
      charts: {
        monthlyRecruitment,
        sourceDistribution: sourceAgg.map((s) => ({ name: s._id, value: s.count })),
        agencyWiseRecruitment: agencyAgg.map((a) => ({
          agency: a._id,
          submitted: a.submitted,
          selected: a.selected,
          joined: a.joined,
        })),
        referralPerformance: referralAgg.map((r) => ({
          employee: r._id,
          referrals: r.referrals,
          selected: r.selected,
          joined: r.joined,
        })),
        departmentHiring: deptAgg.map((d) => ({
          department: d._id,
          total: d.total,
          selected: d.selected,
          joined: d.joined,
        })),
        selectionConversion,
        pipelineAnalytics,
      },
      pendingActions: {
        awaitingScreening,
        upcomingInterviews,
        offersAwaitingApproval,
        joiningReminders,
        pendingOnboardingForms,
        documentsAwaitingVerification: docsAwaitingVerification.map((o) => ({
          _id: o._id,
          candidateRef: o.candidateRef,
          candidateId: o.candidateId,
          fullName: o.personalInfo?.fullName,
          status: o.status,
          submittedAt: o.submittedAt,
          pendingDocCount: (o.documents || []).filter((d) => d.fileUrl && d.verificationStatus === 'Pending').length,
        })),
      },
    },
  });
});

export const getEmployeeDashboard = asyncHandler(async (req, res) => {
  const referrals = await Referral.find({ referredByUserRef: req.user._id })
    .sort({ createdAt: -1 })
    .populate('candidateRef', 'candidateId name applyingPosition department currentStage joiningDate joiningStatus');

  const stats = {
    totalReferrals: referrals.length,
    underScreening: referrals.filter((r) => ['New Application', 'Screening'].includes(r.currentStage)).length,
    shortlisted: referrals.filter((r) =>
      ['Shortlisted', 'Interview Scheduled', 'Technical Interview', 'HR Interview', 'Management Interview'].includes(r.currentStage)
    ).length,
    selected: referrals.filter((r) =>
      ['Selected', 'Offer Letter Generated', 'Offer Accepted', 'Joining Pending'].includes(r.currentStage)
    ).length,
    joined: referrals.filter((r) => ['Joined', 'Onboarding Completed'].includes(r.currentStage)).length,
    rewardsEarned: referrals
      .filter((r) => ['Approved', 'Paid'].includes(r.rewardStatus))
      .reduce((acc, r) => acc + (r.rewardAmount || 0), 0),
    rewardsPending: referrals
      .filter((r) => r.rewardStatus === 'Pending')
      .reduce((acc, r) => acc + (r.rewardAmount || 0), 0),
  };

  const [settings, latestMagazine] = await Promise.all([
    getCompanySettings(),
    MagazineIssue.findOne({ status: 'Published' })
      .sort({ publishedAt: -1, createdAt: -1 })
      .select('issueCode issueNumber editionLabel headline subheadline coverTag theme coverImageUrl publishedAt readingTimeMinutes'),
  ]);

  res.json({
    success: true,
    data: {
      stats,
      referrals,
      referralPolicy: settings.referralPolicy,
      latestMagazine,
    },
  });
});

export const getAgencyDashboard = asyncHandler(async (req, res) => {
  const agencyId = req.user.agencyRef?._id || req.user.agencyRef;
  if (!agencyId) throw new AppError('No recruitment agency linked to this account.', 403);

  const candidates = await Candidate.find({ agencyRef: agencyId, source: 'Agency' })
    .sort({ createdAt: -1 })
    .select('candidateId name email mobile applyingPosition department location fromLocation currentStage excelStatus sharedFeedback applicationDate joiningDate joiningStatus actualJoinedAt');

  const candIds = candidates.map((c) => c._id);
  const [offers, upcomingInterviews] = await Promise.all([
    OfferLetter.find({ candidateRef: { $in: candIds } })
      .sort({ createdAt: -1 })
      .select('candidateRef offerNumber status emailDeliveryStatus emailSentAt candidateAcceptedAt dateOfJoining'),
    Interview.find({ candidateRef: { $in: candIds }, result: 'Pending' })
      .sort({ interviewDate: 1 })
      .limit(8)
      .select('candidateRef candidateId candidateName position round interviewDate interviewTime mode'),
  ]);

  const offerMap = new Map();
  for (const o of offers) {
    if (!offerMap.has(String(o.candidateRef))) offerMap.set(String(o.candidateRef), o);
  }

  const stats = {
    totalSubmitted: candidates.length,
    underScreening: candidates.filter((c) => ['New Application', 'Screening'].includes(c.currentStage)).length,
    shortlisted: candidates.filter((c) => c.currentStage === 'Shortlisted').length,
    interviewsScheduled: candidates.filter((c) =>
      ['Interview Scheduled', 'Technical Interview', 'HR Interview', 'Management Interview'].includes(c.currentStage)
    ).length,
    selected: candidates.filter((c) =>
      ['Selected', 'Offer Letter Generated', 'Offer Accepted', 'Joining Pending'].includes(c.currentStage)
    ).length,
    offersReleased: offers.filter((o) => ['Sent', 'Accepted'].includes(o.status)).length,
    joined: candidates.filter((c) => ['Joined', 'Onboarding Completed'].includes(c.currentStage)).length,
  };

  // Stage chart for agency report
  const stageCounts = {};
  for (const c of candidates) {
    stageCounts[c.currentStage] = (stageCounts[c.currentStage] || 0) + 1;
  }
  const stageBreakdown = Object.entries(stageCounts).map(([stage, count]) => ({ stage, count }));

  const enrichedCandidates = candidates.map((c) => {
    const obj = c.toObject();
    const o = offerMap.get(String(c._id));
    obj.offerStatus = o ? o.status : 'Not Released';
    obj.offerEmailSentAt = o ? o.emailSentAt : null;
    obj.offerAcceptedAt = o ? o.candidateAcceptedAt : null;
    return obj;
  });

  res.json({
    success: true,
    data: {
      stats,
      stageBreakdown,
      upcomingInterviews,
      candidates: enrichedCandidates,
    },
  });
});

export const getRecruitmentReports = asyncHandler(async (req, res) => {
  const { startDate, endDate, source, department, format } = req.query;
  const filter = {};

  if (req.user.role === ROLES.AGENCY) {
    filter.agencyRef = req.user.agencyRef?._id || req.user.agencyRef;
    filter.source = 'Agency';
  } else if (source && source !== 'all') {
    filter.source = source;
  }

  if (department && department !== 'all') filter.department = department;
  if (startDate || endDate) {
    filter.applicationDate = {};
    if (startDate) filter.applicationDate.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.applicationDate.$lte = end;
    }
  }

  const candidates = await Candidate.find(filter)
    .sort({ applicationDate: -1 })
    .select(
      'candidateId name email mobile applyingPosition department source agencyName referredByName currentStage applicationDate joiningDate joiningStatus convertedEmployeeId'
    );

  if (format === 'csv') {
    const headers = [
      'Candidate ID',
      'Name',
      'Email',
      'Mobile',
      'Position',
      'Department',
      'Source',
      'Agency / Referrer',
      'Stage',
      'Application Date',
      'Joining Date',
      'Joining Status',
      'Employee ID',
    ];
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = candidates.map((c) =>
      [
        c.candidateId || 'Not Assigned',
        c.name,
        c.email,
        c.mobile,
        c.applyingPosition,
        c.department,
        c.source,
        c.agencyName || c.referredByName || 'Direct',
        c.currentStage,
        c.applicationDate ? new Date(c.applicationDate).toISOString().slice(0, 10) : '',
        c.joiningDate ? new Date(c.joiningDate).toISOString().slice(0, 10) : '',
        c.joiningStatus || '',
        c.convertedEmployeeId || '',
      ]
        .map(escapeCsv)
        .join(',')
    );
    const csv = [headers.map(escapeCsv).join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="alpha-elevators-recruitment-report.csv"');
    return res.send(csv);
  }

  const summary = {
    total: candidates.length,
    screened: candidates.filter((c) => c.currentStage !== 'New Application').length,
    selected: candidates.filter((c) =>
      ['Selected', 'Offer Letter Generated', 'Offer Accepted', 'Joining Pending', 'Joined', 'Onboarding Completed'].includes(c.currentStage)
    ).length,
    joined: candidates.filter((c) => ['Joined', 'Onboarding Completed'].includes(c.currentStage)).length,
    onboarded: candidates.filter((c) => c.currentStage === 'Onboarding Completed').length,
    rejected: candidates.filter((c) => c.currentStage === 'Rejected').length,
  };

  res.json({ success: true, summary, data: candidates });
});

export const getOnboardingDashboard = asyncHandler(async (_req, res) => {
  const [
    offersAccepted,
    joiningPending,
    employeesJoined,
    onboardingPending,
    onboardingCompleted,
    totalEmployees,
    statusAgg,
    docAgg,
    deptEmpAgg,
    joiningReminders,
    pendingOnboardingForms,
    docsAwaitingVerification,
    recentOnboardings,
    submittedCount,
  ] = await Promise.all([
    Candidate.countDocuments({
      currentStage: { $in: ['Offer Accepted', 'Joining Pending', 'Joined', 'Onboarding Completed'] },
    }),
    Candidate.countDocuments({ currentStage: 'Joining Pending' }),
    Candidate.countDocuments({ currentStage: { $in: ['Joined', 'Onboarding Completed'] } }),
    Onboarding.countDocuments({ status: { $nin: ['Completed'] } }),
    Onboarding.countDocuments({ status: 'Completed' }),
    Employee.countDocuments({ status: 'Active' }),

    // Onboarding status breakdown
    Onboarding.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),

    // Document verification breakdown across all onboarding documents
    Onboarding.aggregate([
      { $unwind: '$documents' },
      { $group: { _id: '$documents.verificationStatus', count: { $sum: 1 } } },
    ]),

    // Active employees by department
    Employee.aggregate([
      { $match: { status: 'Active' } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),

    // 3 Onboarding-related pending queues
    Reminder.find({ status: { $in: ['Scheduled', 'Sent'] }, hrAction: 'None' })
      .sort({ joiningDate: 1 })
      .limit(6)
      .select('candidateRef candidateId candidateName joiningDate scheduledFor status'),
    Onboarding.find({ status: { $in: ['Link Sent', 'In Progress', 'Changes Requested'] } })
      .sort({ createdAt: -1 })
      .limit(6)
      .select('candidateRef candidateId personalInfo.fullName status progressPercentage tokenExpiresAt'),
    Onboarding.find({ status: { $in: ['Submitted', 'Under Verification'] } })
      .sort({ submittedAt: -1 })
      .limit(6)
      .select('candidateRef candidateId personalInfo.fullName status submittedAt documents'),

    // Recent onboardings tracker
    Onboarding.find()
      .sort({ updatedAt: -1 })
      .limit(10)
      .select(
        'candidateRef candidateId personalInfo.fullName employmentInfo.designation employmentInfo.department employmentInfo.dateOfJoining status progressPercentage employeeIdGenerated updatedAt'
      ),
    Onboarding.countDocuments({ status: { $in: ['Submitted', 'Under Verification', 'Approved', 'Completed'] } }),
  ]);

  const docOrder = ['Verified', 'Pending', 'Rejected', 'Not Uploaded'];
  const docMap = new Map(docAgg.map((d) => [d._id, d.count]));
  const documentVerificationStats = docOrder.map((status) => ({
    status,
    count: docMap.get(status) || 0,
  }));

  const joiningToOnboardingFunnel = [
    { step: 'Offer Accepted', count: offersAccepted },
    { step: 'Joining Pending', count: joiningPending },
    { step: 'Joined', count: employeesJoined },
    { step: 'Form Submitted', count: submittedCount },
    { step: 'Completed (EMP ID)', count: onboardingCompleted },
  ];

  res.json({
    success: true,
    data: {
      stats: {
        offersAccepted,
        joiningPending,
        employeesJoined,
        onboardingPending,
        docsAwaitingVerification: docsAwaitingVerification.length,
        onboardingCompleted,
        totalEmployees,
      },
      pendingActions: {
        joiningReminders,
        pendingOnboardingForms,
        documentsAwaitingVerification: docsAwaitingVerification.map((o) => ({
          _id: o._id,
          candidateRef: o.candidateRef,
          candidateId: o.candidateId,
          fullName: o.personalInfo?.fullName,
          status: o.status,
          submittedAt: o.submittedAt,
          pendingDocCount: (o.documents || []).filter((d) => d.fileUrl && d.verificationStatus === 'Pending').length,
        })),
      },
      charts: {
        onboardingStatusDistribution: statusAgg.map((s) => ({ name: s._id || 'Unknown', value: s.count })),
        joiningToOnboardingFunnel,
        documentVerificationStats,
        departmentEmployees: deptEmpAgg.map((d) => ({ department: d._id || 'General', employees: d.count })),
      },
      recentOnboardings,
    },
  });
});
