import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Lock, AlertCircle, BadgeCheck } from 'lucide-react';
import api from '../../services/api';
import { BrandLogo, LoadingSpinner } from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../utils/formatters';

export default function ActivateAccountPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [account, setAccount] = useState(null);
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get(`/auth/activate/${token}`)
      .then((res) => setAccount(res.data.account))
      .catch((err) => setError(extractErrorMessage(err, 'Invalid or expired activation link.')))
      .finally(() => setLoading(false));
  }, [token]);

  const handleActivate = async (e) => {
    e.preventDefault();
    if (password.length < 8) return toast.error('Password must be at least 8 characters.');
    if (password !== confirm) return toast.error('Passwords do not match.');
    setSubmitting(true);
    try {
      await api.post(`/auth/activate/${token}`, { password });
      toast.success('Employee account activated! Sign in via the Employee Portal.');
      navigate('/login/employee');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 flex flex-col justify-center items-center px-4 py-12">
      <div className="mb-8">
        <BrandLogo variant="light" className="h-11" />
      </div>
      <div className="bg-white rounded-2xl shadow-elevated max-w-lg w-full p-8">
        {loading ? (
          <LoadingSpinner label="Verifying activation link..." />
        ) : error ? (
          <div className="text-center py-6">
            <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-navy-900">Activation Link Unavailable</h2>
            <p className="text-sm text-slate-600 mt-2">{error}</p>
            <Link to="/login/employee" className="btn-primary mt-6 inline-flex">
              Go to Employee Login
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
                <BadgeCheck className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-navy-900">Welcome to Alpha Elevators!</h1>
                <p className="text-xs text-slate-500">Activate your official Employee Portal account</p>
              </div>
            </div>

            <div className="bg-navy-50/70 border border-navy-100 rounded-xl p-4 mb-6 grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-500">Employee Name</p>
                <p className="font-bold text-navy-900 mt-0.5">{account?.name}</p>
              </div>
              <div>
                <p className="text-slate-500">Official Employee ID</p>
                <p className="font-bold text-teal-700 font-mono mt-0.5">{account?.employeeRef?.employeeId || 'Assigned'}</p>
              </div>
              <div>
                <p className="text-slate-500">Designation</p>
                <p className="font-semibold text-slate-800 mt-0.5">{account?.designation}</p>
              </div>
              <div>
                <p className="text-slate-500">Login Email</p>
                <p className="font-semibold text-slate-800 mt-0.5 truncate">{account?.email}</p>
              </div>
            </div>

            <form onSubmit={handleActivate} className="space-y-4">
              <div>
                <label className="label-text">Create Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Minimum 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-field pl-10"
                  />
                </div>
              </div>
              <div>
                <label className="label-text">Confirm Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Re-enter your password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className="input-field pl-10"
                  />
                </div>
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
                <CheckCircle2 className="w-4 h-4" />
                {submitting ? 'Activating Account...' : 'Activate Employee Account'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
