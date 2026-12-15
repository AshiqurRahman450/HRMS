import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ShieldCheck, Users, Building2, Lock, Mail, ArrowLeft, Eye, EyeOff, KeyRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { BrandLogo } from '../../components/UI';
import { extractErrorMessage } from '../../utils/formatters';

const PORTAL_CONFIG = {
  hr: {
    title: 'HR Administration Login',
    subtitle: 'Access recruitment pipelines, offer letters, joining verification, onboarding, and system controls.',
    icon: ShieldCheck,
    badge: 'HR Admin Portal',
    accentBg: 'from-navy-950 via-navy-800 to-navy-900',
    demoEmail: 'hr@alphaelevators.in',
    demoPass: 'AlphaHR@2026',
    home: '/hr/dashboard',
  },
  employee: {
    title: 'Employee Portal Login',
    subtitle: 'Submit candidate referrals, track referral status, check incentives, and view your employee profile.',
    icon: Users,
    badge: 'Employee Self-Service',
    accentBg: 'from-navy-950 via-blue-900 to-navy-900',
    demoEmail: 'employee@alphaelevators.in',
    demoPass: 'AlphaEmp@2026',
    home: '/employee/dashboard',
  },
  agency: {
    title: 'Recruitment Agency Login',
    subtitle: 'Submit candidates, upload resumes, monitor interview stages, and view agency placement reports.',
    icon: Building2,
    badge: 'Agency Partner Portal',
    accentBg: 'from-navy-950 via-cyan-900 to-navy-900',
    emailPlaceholder: 'Enter your agency portal email',
    home: '/agency/dashboard',
  },
};

export default function PortalLoginPage({ portal = 'hr' }) {
  const cfg = PORTAL_CONFIG[portal] || PORTAL_CONFIG.hr;
  const Icon = cfg.icon;
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm();

  if (user?.role === 'hr') return <Navigate to="/hr/dashboard" replace />;
  if (user?.role === 'employee') return <Navigate to="/employee/dashboard" replace />;
  if (user?.role === 'agency') return <Navigate to="/agency/dashboard" replace />;

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      await login({ email: values.email, password: values.password, portal });
      toast.success(`Signed in to ${cfg.badge}`);
      navigate(cfg.home, { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to sign in. Check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    setValue('email', cfg.demoEmail);
    setValue('password', cfg.demoPass);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-white">
      {/* Left Corporate Branding Panel */}
      <div className={`hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br ${cfg.accentBg} text-white relative overflow-hidden`}>
        <div className="absolute -right-24 -bottom-24 w-96 h-96 rounded-full bg-tealbrand-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10">
          {portal === 'agency' ? (
            <div className="inline-block">
              <BrandLogo variant="light" className="h-11" />
            </div>
          ) : (
            <Link to="/login" className="inline-block">
              <BrandLogo variant="light" className="h-11" />
            </Link>
          )}
          <div className="mt-14 max-w-md">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-tealbrand-400 mb-5">
              <Icon className="w-3.5 h-3.5" /> {cfg.badge}
            </span>
            <h2 className="text-3xl font-extrabold leading-tight">
              Automated Hiring, Seamless Onboarding & Workforce Excellence.
            </h2>
            <p className="text-slate-300 mt-4 text-sm leading-relaxed">{cfg.subtitle}</p>
          </div>
        </div>

        <div className="relative z-10 border-t border-white/15 pt-6 text-xs text-slate-300 space-y-1">
          <p className="font-semibold text-white">RANALPHA ELEVATORS PRIVATE LIMITED</p>
          <p>99, A-Block, Annanagar, Anna Nagar East, Chennai 600 102</p>
          <p>GSTIN: 33AAOCR4869B1Z7 &bull; www.alphaelevators.in</p>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-10 bg-slate-50/50">
        <div className="w-full max-w-md mx-auto">
          <div className="lg:hidden mb-8 flex items-center justify-between">
            <BrandLogo variant="dark" className="h-9" />
          </div>

          {portal !== 'agency' && (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-navy-800 mb-6"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Switch Portal
            </Link>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-8">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 rounded-xl bg-navy-50 text-navy-800">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-navy-900">{cfg.title}</h1>
                <p className="text-xs text-slate-500">Enter your credentials to continue</p>
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              <div>
                <label className="label-text">Work / Portal Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    placeholder={cfg.emailPlaceholder || cfg.demoEmail}
                    {...register('email', { required: 'Email address is required' })}
                    className="input-field pl-10"
                  />
                </div>
                {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="label-text mb-0">Password</label>
                  <Link to="/forgot-password" className="text-xs font-semibold text-blue-600 hover:text-blue-800">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    placeholder="Enter your password"
                    {...register('password', { required: 'Password is required' })}
                    className="input-field pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>}
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5 mt-2">
                {submitting ? 'Signing in...' : `Sign In to ${cfg.badge}`}
              </button>
            </form>

            {/* Quick Credential Helper for Initial Access (Hidden on Recruitment Agency Login) */}
            {portal !== 'agency' && cfg.demoEmail && (
              <div className="mt-6 pt-5 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                  <div className="text-xs text-slate-600">
                    <p className="font-semibold text-navy-800 flex items-center gap-1">
                      <KeyRound className="w-3.5 h-3.5 text-blue-600" /> Default Seed Account
                    </p>
                    <p className="font-mono text-[11px] mt-0.5 text-slate-500">{cfg.demoEmail}</p>
                  </div>
                  <button
                    type="button"
                    onClick={fillDemo}
                    className="text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors shrink-0"
                  >
                    Auto-fill
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Portal Switcher Links (Hidden on Recruitment Agency Login) */}
          {portal !== 'agency' && (
            <div className="mt-6 flex items-center justify-center gap-4 text-xs text-slate-500">
              {portal !== 'hr' && (
                <Link to="/login/hr" className="font-semibold hover:text-navy-800">
                  HR Portal
                </Link>
              )}
              {portal !== 'employee' && (
                <Link to="/login/employee" className="font-semibold hover:text-navy-800">
                  Employee Portal
                </Link>
              )}
              {portal !== 'agency' && (
                <Link to="/login/agency" className="font-semibold hover:text-navy-800">
                  Agency Portal
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
