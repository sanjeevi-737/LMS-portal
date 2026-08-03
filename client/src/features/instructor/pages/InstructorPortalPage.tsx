import { Link } from 'react-router-dom';
import { useInstructorDashboard } from '@/features/dashboard/hooks';
import { useInstructorCourses } from '@/features/instructor/hooks';
import { BarChart } from '@/components/BarChart';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { formatDate } from '@/utils/format';

export const InstructorPortalPage = () => {
  const { data: dashboard, isLoading } = useInstructorDashboard();
  useInstructorCourses();

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }

  const stats = dashboard?.stats;
  const enrollmentsByCourse = dashboard?.enrollmentsByCourse ?? { labels: [], data: [] };
  const recentEnrollments = dashboard?.recentEnrollments ?? [];

  const statCards = stats
    ? [
        { label: 'Total courses', value: stats.totalCourses, color: 'text-brand-600 dark:text-brand-400' },
        { label: 'Published', value: stats.publishedCourses, color: 'text-emerald-600 dark:text-emerald-400' },
        { label: 'Total enrollments', value: stats.totalEnrollments, color: 'text-amber-600 dark:text-amber-400' },
        {
          label: 'Estimated revenue',
          value: `$${stats.estimatedRevenue.toLocaleString('en-US', { maximumFractionDigits: 0 })}`,
          color: 'text-slate-900 dark:text-white',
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
            <p className={`mt-2 text-3xl font-semibold ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Enrollments by course</h2>
            <Link to="/instructor/analytics">
              <Button variant="ghost" size="sm">
                Details
              </Button>
            </Link>
          </div>
          <BarChart labels={enrollmentsByCourse.labels} data={enrollmentsByCourse.data} className="mt-5" />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 px-6 py-4 dark:border-slate-800">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Recent enrollments</h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentEnrollments.length === 0 && (
              <p className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                No enrollments yet.
              </p>
            )}
            {recentEnrollments.map((enrollment) => (
              <div key={enrollment.id} className="flex items-center justify-between px-6 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-xs font-medium text-white">
                    {enrollment.student?.name?.charAt(0).toUpperCase() ?? 'U'}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      {enrollment.student?.name ?? 'Anonymous'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{enrollment.course?.title}</p>
                  </div>
                </div>
                <span className="text-xs text-slate-400">{formatDate(enrollment.enrolledAt)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
