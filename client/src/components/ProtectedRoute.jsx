import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div className="center-screen muted">Loading…</div>;
  // Remember where they were going, so login can send them back (e.g. an invite link)
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return <Outlet />;
}
