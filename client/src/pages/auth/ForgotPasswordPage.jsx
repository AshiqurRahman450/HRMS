import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { BrandLogo } from '../../components/UI';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../utils/formatters';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [devToken, setDevToken] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setSent(true);
      if (res.data.devResetToken) setDevToken(res.data.devResetToken);
      toast.success(res.data.message);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-12">
      <div className="mb-6">
        <BrandLogo variant="dark" className="h-10" />
      </div>
      <div className="card max-w-md w-full p-8">
        {!sent ? (
          <>
            <h1 className="text-xl font-bold text-navy-900">Reset Your Password</h1>
            <p className="text-sm text-slate-500 mt-1">
              Enter your registered email address and we will send a secure password reset link.
            </p>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="label-text">Registered Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@alphaelevators.in"
                    className="input-field pl-10"
                  />
                </div>
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
              </button>
            </form>
          </>
        ) : (
          <div className="text-center py-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-navy-900">Check Your Email</h2>
            <p className="text-sm text-slate-600 mt-2">
              If an account exists for <strong>{email}</strong>, a password reset link has been sent (valid for 1 hour).
            </p>
            {devToken && (
              <div className="mt-4 p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-800">
                <p className="font-semibold mb-1">Development Mode Reset Link:</p>
                <Link to={`/reset-password/${devToken}`} className="underline font-bold">
                  Open Password Reset Page
                </Link>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-slate-100 text-center">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800">
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Portal Login
          </Link>
        </div>
      </div>
    </div>
  );
}
