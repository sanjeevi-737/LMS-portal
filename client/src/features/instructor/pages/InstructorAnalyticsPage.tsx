import { Link } from 'react-router-dom';
import { useInstructorDashboard } from '@/features/dashboard/hooks';
import { BarChart } from '@/components/BarChart';
import { Spinner } from '@/components/ui/Spinner';
import { formatPrice } from '@/utils/format';

export const InstructorAnalyticsPage = () => {
  const { data: dashboard, isLoading } = useInstructorDashboard();

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }

  const stats = dashboard?.stats;
  const enrollmentsByCourse = dashboard?.enrollmentsByCourse ?? { labels: [], data: [] };
  const courses = dashboard?.courses ?? [];

  const statCards = stats
    ? [
        { label: 'Published courses', value: stats.publishedCourses, color: 'text-brand-600 dark:text-brand-400' },
        { label: 'Total enrollments', value: stats.totalEnrollments, color: 'text-emerald-600 dark:text-emerald-400' },
        {
          label: 'Estimated revenue',
          value: `$${stats.estimatedRevenue.toLocaleString('en-US', { maximumFractionDigits: 0 })}`,
          color: 'text-amber-600 dark:text-amber-400',
        },
      ]
    : [];

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-3">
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

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Enrollments by course</h2>
        <BarChart labels={enrollmentsByCourse.labels} data={enrollmentsByCourse.data} className="mt-6" />
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Course performance</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-6 py-3 font-medium">Course</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium">Enrollments</th>
                <th className="px-6 py-3 font-medium">Rating</th>
                <th className="px-6 py-3 font-medium">Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {courses.map((course) => (
                <tr key={course.id}>
                  <td className="max-w-xs px-6 py-3">
                    <Link
                      to={`/instructor/courses/${course.id}`}
                      className="block truncate font-medium text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                    >
                      {course.title}
                    </Link>
                  </td>
                  <td className="px-6 py-3 capitalize text-slate-600 dark:text-slate-300">{course.status}</td>
                  <td className="px-6 py-3 text-slate-600 dark:text-slate-300">{course.enrollmentCount}</td>
                  <td className="px-6 py-3 text-slate-600 dark:text-slate-300">
                    {course.ratingCount > 0 ? `${course.averageRating.toFixed(1)} (${course.ratingCount})` : '—'}
                  </td>
                  <td className="px-6 py-3 text-slate-600 dark:text-slate-300">
                    {formatPrice(course.price, course.isFree)}
                  </td>
                </tr>
              ))}
              {courses.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-500 dark:text-slate-400">
                    No courses yet.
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
