import { Link } from 'react-router-dom';
import { useAdminDashboard } from '@/features/admin/hooks';
import { BarChart } from '@/components/BarChart';
import { RevenueChart } from '@/components/RevenueChart';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { formatDate } from '@/utils/format';

export const AdminOverviewPage = () => {
  const { data: dashboard, isLoading } = useAdminDashboard();

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }

  const stats = dashboard?.stats;
  const usersByRole = dashboard?.usersByRole ?? { labels: [], data: [] };
  const revenueByDay = dashboard?.revenueByDay ?? { labels: [], data: [] };
  const topCourses = dashboard?.topCourses ?? [];
  const recentUsers = dashboard?.recentUsers ?? [];
  const pendingCourses = dashboard?.pendingCourses ?? [];

  const statCards = stats
    ? [
        { label: 'Total users', value: stats.totalUsers, color: 'text-brand-600 dark:text-brand-400' },
        { label: 'Instructors', value: stats.totalInstructors, color: 'text-indigo-600 dark:text-indigo-400' },
        { label: 'Courses', value: stats.totalCourses, color: 'text-emerald-600 dark:text-emerald-400' },
        { label: 'Published', value: stats.publishedCourses, color: 'text-teal-600 dark:text-teal-400' },
        { label: 'Pending approvals', value: stats.pendingApprovals, color: 'text-amber-600 dark:text-amber-400' },
        { label: 'Enrollments', value: stats.totalEnrollments, color: 'text-sky-600 dark:text-sky-400' },
        { label: 'Paid orders', value: stats.ordersCount, color: 'text-slate-900 dark:text-white' },
        {
          label: 'Total revenue',
          value: `$${stats.totalRevenue.toLocaleString('en-US', { maximumFractionDigits: 2 })}`,
          color: 'text-amber-600 dark:text-amber-400',
        },
      ]
    : [];

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900"
          >
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{card.label}</p>
            <p className={`mt-2 text-2xl font-semibold ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Revenue (last 30 days)</h2>
            <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">
              ${(revenueByDay.data.reduce((sum, value) => sum + (value ?? 0), 0) ?? 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}
            </p>
          </div>
          <RevenueChart labels={revenueByDay.labels} data={revenueByDay.data} className="mt-5" />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 px-6 py-4 dark:border-slate-800">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Top courses</h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {topCourses.length === 0 && (
              <p className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                No paid enrollments yet.
              </p>
            )}
            {topCourses.map((course, index) => (
              <Link
                key={course.id}
                to={`/admin/courses?q=${encodeURIComponent(course.title)}`}
                className="flex items-center gap-3 px-6 py-3.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{course.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {course.enrollments} enrollment{course.enrollments === 1 ? '' : 's'}
                  </p>
                </div>
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  ${course.revenue.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Users by role</h2>
          <BarChart labels={usersByRole.labels} data={usersByRole.data} className="mt-5" />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Pending approvals</h2>
            <Link to="/admin/courses?status=published&isApproved=false">
              <Button variant="ghost" size="sm">
                Review all
              </Button>
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {pendingCourses.length === 0 && (
              <p className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                Nothing waiting for review.
              </p>
            )}
            {pendingCourses.map((course) => (
              <Link
                key={course.id}
                to={`/admin/courses?status=published&isApproved=false`}
                className="flex items-center justify-between gap-3 px-6 py-3.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{course.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {course.instructor?.name ?? 'Unknown instructor'} · {formatDate(course.updatedAt)}
                  </p>
                </div>
                <Badge variant="amber">Pending</Badge>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Recent users</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-6 py-3 font-medium">User</th>
                <th className="px-6 py-3 font-medium">Role</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentUsers.map((user) => (
                <tr key={user.id}>
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-medium text-white">
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900 dark:text-white">{user.name}</p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-3 capitalize text-slate-600 dark:text-slate-300">{user.role}</td>
                  <td className="px-6 py-3">
                    <Badge variant={user.isActive ? 'green' : 'red'}>
                      {user.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td className="px-6 py-3 text-slate-600 dark:text-slate-300">{formatDate(user.createdAt)}</td>
                </tr>
              ))}
              {recentUsers.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-slate-500 dark:text-slate-400">
                    No users yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
