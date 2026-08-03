import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { FullPageLoader } from '@/components/FullPageLoader';

export const ProtectedRoute = () => {
  const { isAuthenticated, status } = useAuth();
  const location = useLocation();

  if (status === 'loading' || (!isAuthenticated && status === 'idle')) {
    return <FullPageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};
