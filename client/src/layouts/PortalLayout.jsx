import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Kanban,
  CalendarClock,
  FileText,
  BellRing,
  ClipboardCheck,
  UserCheck,
  Building2,
  Share2,
  BarChart3,
  Settings,
  Bell,
  Search,
  LogOut,
  Menu,
  X,
  UserPlus,
  UserCircle,
  ShieldCheck,
  Mail,
  CheckCheck,
  KeyRound,
  Target,
  ClipboardList,
  Lightbulb,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { BrandLogo, Modal } from '../components/UI';
import { extractErrorMessage, formatDateTime } from '../utils/formatters';

const NAV_BY_ROLE = {
  hr: [
    {
      group: 'Overview',
      items: [
        { label: 'HR Dashboard', to: '/hr/dashboard', icon: LayoutDashboard },
        { label: 'TA Dashboard', to: '/hr/ta-dashboard', icon: Target },
        { label: 'Onboarding Dashboard', to: '/hr/onboarding-dashboard', icon: ClipboardList },
        { label: 'Recruitment Pipeline', to: '/hr/pipeline', icon: Kanban },
      ],
    },
    {
      group: 'Talent Acquisition',
      items: [
        { label: 'All Candidates', to: '/hr/candidates', icon: Users },
        { label: 'Interviews', to: '/hr/interviews', icon: CalendarClock },
        { label: 'Offer Letters', to: '/hr/offers', icon: FileText },
        { label: 'Joining Reminders', to: '/hr/joining-reminders', icon: BellRing },
        { label: 'Onboarding & Verify', to: '/hr/onboarding', icon: ClipboardCheck },
      ],
    },
    {
      group: 'Organization',
      items: [
        { label: 'Employees', to: '/hr/employees', icon: UserCheck },
        { label: 'Employee Ideas', to: '/hr/ideas', icon: Lightbulb },
        { label: 'Company Magazine', to: '/hr/magazine', icon: BookOpen },
        { label: 'Recruitment Agencies', to: '/hr/agencies', icon: Building2 },
        { label: 'Employee Referrals', to: '/hr/referrals', icon: Share2 },
      ],
    },
    {
      group: 'Governance',
      items: [
        { label: 'Analytics & Reports', to: '/hr/reports', icon: BarChart3 },
        { label: 'Email & Audit Logs', to: '/hr/logs', icon: ShieldCheck },
        { label: 'System Settings', to: '/hr/settings', icon: Settings },
      ],
    },
  ],
  employee: [
    {
      group: 'Employee Self-Service',
      items: [
        { label: 'My Dashboard', to: '/employee/dashboard', icon: LayoutDashboard },
        { label: 'Refer a Candidate', to: '/employee/refer', icon: UserPlus },
        { label: 'My Referrals', to: '/employee/referrals', icon: Share2 },
        { label: 'COVE – Culling Out Innovative Ideas!', to: '/employee/ideas', icon: Lightbulb, wrap: true },
        { label: 'Company Magazine', to: '/employee/magazine', icon: BookOpen },
        { label: 'My Profile', to: '/employee/profile', icon: UserCircle },
        { label: 'Notifications', to: '/employee/notifications', icon: Bell },
      ],
    },
  ],
  agency: [
    {
      group: 'Agency Partner Portal',
      items: [
        { label: 'Agency Dashboard', to: '/agency/dashboard', icon: LayoutDashboard },
        { label: 'Submit Candidate', to: '/agency/submit', icon: UserPlus },
        { label: 'Submitted Candidates', to: '/agency/candidates', icon: Users },
        { label: 'Interviews & Feedback', to: '/agency/interviews', icon: CalendarClock },
        { label: 'Placements & Reports', to: '/agency/reports', icon: BarChart3 },
        { label: 'Notifications', to: '/agency/notifications', icon: Bell },
      ],
    },
  ],
};

const PORTAL_META = {
  hr: { badge: 'HR Administration', color: 'bg-tealbrand-500/20 text-tealbrand-400 border-tealbrand-400/30' },
  employee: { badge: 'Employee Portal', color: 'bg-blue-500/20 text-blue-300 border-blue-400/30' },
  agency: { badge: 'Agency Partner', color: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/30' },
};

export default function PortalLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [globalSearch, setGlobalSearch] = useState('');
  const [pwdModal, setPwdModal] = useState(false);
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdSaving, setPwdSaving] = useState(false);

  const navGroups = NAV_BY_ROLE[user?.role] || [];
  const meta = PORTAL_META[user?.role] || PORTAL_META.hr;

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications?limit=12');
      setNotifications(res.data.data || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // silent poll fail
    }
  };

  useEffect(() => {
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 30000);
    return () => clearInterval(timer);
  }, []);

  const handleMarkRead = async (n) => {
    try {
      if (!n.isRead) {
        await api.patch(`/notifications/${n._id}/read`);
        fetchNotifications();
      }
      setNotifOpen(false);
      if (n.actionUrl) navigate(n.actionUrl);
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      fetchNotifications();
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const q = globalSearch.trim();
    if (!q) return;
    if (user.role === 'hr') navigate(`/hr/candidates?search=${encodeURIComponent(q)}`);
    else if (user.role === 'agency') navigate(`/agency/candidates?search=${encodeURIComponent(q)}`);
    else navigate(`/employee/referrals`);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      return toast.error('New password and confirmation do not match.');
    }
    setPwdSaving(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      toast.success('Password updated successfully.');
      setPwdModal(false);
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setPwdSaving(false);
    }
  };

  const handleLogout = () => {
    const portal = user?.role || 'hr';
    logout();
    navigate(`/login/${portal}`);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-navy-800 text-slate-200">
      {/* Brand header */}
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center justify-between">
          <BrandLogo variant="light" className="h-9 max-w-[180px]" />
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${meta.color}`}>
            {meta.badge}
          </span>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map((grp) => (
          <div key={grp.group}>
            <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">
              {grp.group}
            </p>
            <div className="space-y-1">
              {grp.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className={item.wrap ? 'leading-snug' : 'truncate'}>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer user summary */}
      <div className="p-4 border-t border-white/10 bg-navy-900/60">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-tealbrand-500/20 border border-tealbrand-400/40 flex items-center justify-center text-tealbrand-400 font-bold text-sm shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() || 'A'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
            <p className="text-[11px] text-slate-400 truncate">
              {user?.agencyRef?.name || user?.employeeRef?.employeeId || user?.designation || user?.email}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setPwdModal(true)}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-slate-200 transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5" /> Password
          </button>
          <button
            onClick={handleLogout}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-xs font-medium text-rose-200 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f4f6f9]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30 shadow-lg">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-68 max-w-[82vw] h-full shadow-2xl">
            <SidebarContent />
          </div>
          <div className="flex-1 bg-navy-950/60 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>

            <form onSubmit={handleQuickSearch} className="relative flex-1 max-w-md hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search candidates, IDs (AE-CAN-...), positions..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-slate-100/80 border border-transparent rounded-lg focus:bg-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
              />
            </form>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-3">
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  if (!notifOpen) fetchNotifications();
                }}
                className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-elevated border border-slate-200 z-40 overflow-hidden">
                    <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold text-navy-900">Notifications</h4>
                        <p className="text-[11px] text-slate-500">{unreadCount} unread</p>
                      </div>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1"
                        >
                          <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <p className="py-10 text-center text-xs text-slate-500">No notifications yet.</p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n._id}
                            onClick={() => handleMarkRead(n)}
                            className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                              !n.isRead ? 'bg-blue-50/40' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className={`text-xs font-semibold ${!n.isRead ? 'text-navy-900' : 'text-slate-700'}`}>
                                {n.title}
                              </p>
                              {!n.isRead && <span className="w-2 h-2 rounded-full bg-blue-600 mt-1 shrink-0" />}
                            </div>
                            <p className="text-xs text-slate-600 mt-1 line-clamp-2">{n.message}</p>
                            <p className="text-[10px] text-slate-400 mt-1.5">{formatDateTime(n.createdAt)}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {user?.role === 'hr' && (
              <button
                onClick={() => navigate('/hr/logs')}
                className="hidden sm:inline-flex p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                title="Email & Audit Logs"
              >
                <Mail className="w-5 h-5" />
              </button>
            )}

            <div className="h-6 w-px bg-slate-200 hidden sm:block" />

            <div className="hidden md:flex flex-col text-right">
              <span className="text-sm font-semibold text-navy-900 leading-tight">{user?.name}</span>
              <span className="text-[11px] text-slate-500">{user?.email}</span>
            </div>
          </div>
        </header>

        {/* Page Outlet */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Change Password Modal */}
      <Modal
        open={pwdModal}
        onClose={() => setPwdModal(false)}
        title="Change Account Password"
        subtitle="Use a strong password of at least 8 characters"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="label-text">Current Password</label>
            <input
              type="password"
              required
              value={pwdForm.currentPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={pwdForm.newPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={pwdForm.confirmPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPwdModal(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={pwdSaving} className="btn-primary">
              {pwdSaving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
