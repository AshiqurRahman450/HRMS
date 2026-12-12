import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './routes/ProtectedRoute';
import PortalLayout from './layouts/PortalLayout';

// Auth & Public Pages
import PortalSelectorPage from './pages/auth/PortalSelectorPage';
import PortalLoginPage from './pages/auth/PortalLoginPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import ActivateAccountPage from './pages/public/ActivateAccountPage';
import PublicOnboardingPage from './pages/public/PublicOnboardingPage';
import NotificationsPage from './pages/common/NotificationsPage';

// HR Portal Pages
import HRDashboardPage from './pages/hr/HRDashboardPage';
import TADashboardPage from './pages/hr/TADashboardPage';
import OnboardingDashboardPage from './pages/hr/OnboardingDashboardPage';
import CandidatesPage from './pages/hr/CandidatesPage';
import PipelineKanbanPage from './pages/hr/PipelineKanbanPage';
import CandidateProfilePage from './pages/hr/CandidateProfilePage';
import InterviewsPage from './pages/hr/InterviewsPage';
import OffersPage from './pages/hr/OffersPage';
import JoiningRemindersPage from './pages/hr/JoiningRemindersPage';
import OnboardingPage from './pages/hr/OnboardingPage';
import EmployeesPage from './pages/hr/EmployeesPage';
import HREmployeeIdeasPage from './pages/hr/EmployeeIdeasPage';
import HRMagazinePage from './pages/hr/HRMagazinePage';
import AgenciesPage from './pages/hr/AgenciesPage';
import ReferralsPage from './pages/hr/ReferralsPage';
import ReportsPage from './pages/hr/ReportsPage';
import LogsPage from './pages/hr/LogsPage';
import SettingsPage from './pages/hr/SettingsPage';

// Employee Portal Pages
import EmployeeDashboardPage from './pages/employee/EmployeeDashboardPage';
import EmployeeReferPage from './pages/employee/EmployeeReferPage';
import EmployeeReferralsPage from './pages/employee/EmployeeReferralsPage';
import EmployeeIdeasPage from './pages/employee/EmployeeIdeasPage';
import EmployeeMagazinePage from './pages/employee/EmployeeMagazinePage';
import EmployeeProfilePage from './pages/employee/EmployeeProfilePage';

// Agency Portal Pages
import AgencyDashboardPage from './pages/agency/AgencyDashboardPage';
import AgencySubmitPage from './pages/agency/AgencySubmitPage';
import AgencyCandidatesPage from './pages/agency/AgencyCandidatesPage';
import AgencyInterviewsPage from './pages/agency/AgencyInterviewsPage';
import AgencyReportsPage from './pages/agency/AgencyReportsPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Portal Selector & Dedicated Logins */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<PortalSelectorPage />} />
            <Route path="/login/hr" element={<PortalLoginPage portal="hr" />} />
            <Route path="/login/employee" element={<PortalLoginPage portal="employee" />} />
            <Route path="/login/agency" element={<PortalLoginPage portal="agency" />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

            {/* Public Token-Gated Candidate Onboarding & Employee Account Activation */}
            <Route path="/onboarding/:token" element={<PublicOnboardingPage />} />
            <Route path="/activate-account/:token" element={<ActivateAccountPage />} />

            {/* HR Administration Portal */}
            <Route
              path="/hr"
              element={
                <ProtectedRoute allowedRoles={['hr']}>
                  <PortalLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<HRDashboardPage />} />
              <Route path="ta-dashboard" element={<TADashboardPage />} />
              <Route path="onboarding-dashboard" element={<OnboardingDashboardPage />} />
              <Route path="pipeline" element={<PipelineKanbanPage />} />
              <Route path="candidates" element={<CandidatesPage />} />
              <Route path="candidates/:id" element={<CandidateProfilePage />} />
              <Route path="interviews" element={<InterviewsPage />} />
              <Route path="offers" element={<OffersPage />} />
              <Route path="joining-reminders" element={<JoiningRemindersPage />} />
              <Route path="onboarding" element={<OnboardingPage />} />
              <Route path="employees" element={<EmployeesPage />} />
              <Route path="ideas" element={<HREmployeeIdeasPage />} />
              <Route path="magazine" element={<HRMagazinePage />} />
              <Route path="agencies" element={<AgenciesPage />} />
              <Route path="referrals" element={<ReferralsPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="logs" element={<LogsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>

            {/* Employee Self-Service Portal */}
            <Route
              path="/employee"
              element={
                <ProtectedRoute allowedRoles={['employee']}>
                  <PortalLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<EmployeeDashboardPage />} />
              <Route path="refer" element={<EmployeeReferPage />} />
              <Route path="referrals" element={<EmployeeReferralsPage />} />
              <Route path="ideas" element={<EmployeeIdeasPage />} />
              <Route path="magazine" element={<EmployeeMagazinePage />} />
              <Route path="profile" element={<EmployeeProfilePage />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>

            {/* Recruitment Agency Partner Portal */}
            <Route
              path="/agency"
              element={
                <ProtectedRoute allowedRoles={['agency']}>
                  <PortalLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AgencyDashboardPage />} />
              <Route path="submit" element={<AgencySubmitPage />} />
              <Route path="candidates" element={<AgencyCandidatesPage />} />
              <Route path="interviews" element={<AgencyInterviewsPage />} />
              <Route path="reports" element={<AgencyReportsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
