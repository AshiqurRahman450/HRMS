import { Link, Navigate } from 'react-router-dom';
import { ShieldCheck, Users, Building2, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../../components/UI';

const PORTALS = [
  {
    key: 'hr',
    title: 'HR Administration Portal',
    subtitle: 'Full Recruitment & HRMS Control',
    description:
      'Manage candidate pipeline, generate automatic Candidate IDs, schedule interviews, issue PDF offer letters, verify joining & onboarding, and convert hires to Employee IDs.',
    to: '/login/hr',
    icon: ShieldCheck,
    accent: 'from-navy-800 to-navy-900',
    badge: 'HR & Admin',
  },
  {
    key: 'employee',
    title: 'Employee Self-Service Portal',
    subtitle: 'Referrals, Tracking & Profile',
    description:
      'Refer talented candidates with resume uploads, track real-time referral pipeline stages, receive instant stage alerts, view referral rewards, and access your employee profile.',
    to: '/login/employee',
    icon: Users,
    accent: 'from-blue-600 to-blue-800',
    badge: 'Internal Staff',
  },
  {
    key: 'agency',
    title: 'Recruitment Agency Portal',
    subtitle: 'Partner Submissions & Placements',
    description:
      'Submit qualified candidates, upload resumes, monitor interview schedules & shared feedback, receive automated selection notifications, and view placement reports.',
    to: '/login/agency',
    icon: Building2,
    accent: 'from-teal-600 to-cyan-800',
    badge: 'Hiring Partners',
  },
];

export default function PortalSelectorPage() {
  const { user } = useAuth();
  if (user?.role === 'hr') return <Navigate to="/hr/dashboard" replace />;
  if (user?.role === 'employee') return <Navigate to="/employee/dashboard" replace />;
  if (user?.role === 'agency') return <Navigate to="/agency/dashboard" replace />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-white/10 bg-navy-950/40 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <BrandLogo variant="light" className="h-10" />
          <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-tealbrand-400 bg-tealbrand-500/10 border border-tealbrand-400/20 px-3.5 py-1.5 rounded-full">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Enterprise HRMS & Recruitment Automation</span>
          </div>
        </div>
      </header>

      {/* Hero + 3 Portal Cards */}
      <main className="flex-1 flex flex-col justify-center max-w-7xl mx-auto px-6 py-12 w-full">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-tealbrand-400 mb-3">
            RANALPHA ELEVATORS PRIVATE LIMITED
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white">
            Alpha Elevators HRMS Portal
          </h1>
          <p className="text-slate-300 mt-4 text-sm sm:text-base leading-relaxed">
            Select your designated portal below to sign in securely. Access permissions are strictly enforced per role.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PORTALS.map((portal) => {
            const Icon = portal.icon;
            return (
              <Link
                key={portal.key}
                to={portal.to}
                className="group relative bg-white rounded-2xl p-6 text-slate-900 shadow-elevated border border-white/20 hover:-translate-y-1 transition-all duration-200 flex flex-col"
              >
                <div className="flex items-center justify-between mb-5">
                  <div className={`p-3.5 rounded-xl bg-gradient-to-br ${portal.accent} text-white shadow-md`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                    {portal.badge}
                  </span>
                </div>

                <h2 className="text-lg font-bold text-navy-900 group-hover:text-blue-700 transition-colors">
                  {portal.title}
                </h2>
                <p className="text-xs font-semibold text-blue-600 mt-0.5">{portal.subtitle}</p>
                <p className="text-sm text-slate-600 mt-3 flex-1 leading-relaxed">{portal.description}</p>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-sm font-semibold text-navy-800 group-hover:text-blue-700">
                  <span>Sign in to Portal</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>

        {/* Footer Info */}
        <footer className="mt-14 text-center text-xs text-slate-400">
          <p>
            99, A-Block, Annanagar, Anna Nagar East, Chennai 600 102 &bull; www.alphaelevators.in &bull; +91 8015129224
          </p>
        </footer>
      </main>
    </div>
  );
}
