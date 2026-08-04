import { Link, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { FullPageLoader } from '@/components/FullPageLoader';
import { Button } from '@/components/ui/Button';

export const InstructorRoute = () => {
  const { user, isAuthenticated, status } = useAuth();

  if (status === 'loading' || (!isAuthenticated && status === 'idle')) {
    return <FullPageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== 'instructor' && user?.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  if (user?.role === 'instructor' && !user.isInstructorApproved) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Instructor application pending
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          Your request to become an instructor is awaiting review by an administrator. Once your
          account is approved you will be able to create and manage courses.
        </p>
        <Link to="/dashboard" className="mt-8 inline-block">
          <Button variant="secondary">Back to dashboard</Button>
        </Link>
      </div>
    );
  }

  return <Outlet />;
};
