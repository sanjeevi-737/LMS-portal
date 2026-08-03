import { NavLink, Outlet } from 'react-router-dom';
import { clsx } from 'clsx';

const tabClass = ({ isActive }: { isActive: boolean }) =>
  clsx(
    'rounded-lg px-4 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-brand-600 text-white shadow-sm'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
  );

export const AdminLayout = () => (
  <div className="mx-auto max-w-7xl px-4 py-8">
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
        Admin Panel
      </h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Moderate courses, manage users and monitor platform health.
      </p>
    </div>
    <nav className="mb-8 flex gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
      <NavLink to="/admin" end className={tabClass}>
        Overview
      </NavLink>
      <NavLink to="/admin/courses" className={tabClass}>
        Courses
      </NavLink>
      <NavLink to="/admin/users" className={tabClass}>
        Users
      </NavLink>
      <NavLink to="/admin/coupons" className={tabClass}>
        Coupons
      </NavLink>
      <NavLink to="/admin/audit" className={tabClass}>
        Audit
      </NavLink>
    </nav>
    <Outlet />
  </div>
);
