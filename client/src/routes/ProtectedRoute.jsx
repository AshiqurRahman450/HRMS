import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from '../components/UI';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <LoadingSpinner label="Verifying portal session..." />
      </div>
    );
  }

  if (!user) {
    const fallbackPortal = allowedRoles?.[0] || 'hr';
    return <Navigate to={`/login/${fallbackPortal}`} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const homeByRole = {
      hr: '/hr/dashboard',
      employee: '/employee/dashboard',
      agency: '/agency/dashboard',
    };
    return <Navigate to={homeByRole[user.role] || '/login'} replace />;
  }

  return children;
}
