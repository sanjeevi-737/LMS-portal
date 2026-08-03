import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useStudentDashboard } from '@/features/dashboard/hooks';
import { BarChart } from '@/components/BarChart';
import { ProgressBar } from '@/components/ProgressBar';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';

export const DashboardPage = () => {
  const { user } = useAuth();
  const { data, isLoading } = useStudentDashboard();

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }

  const stats = data?.stats;
  const continueLearning = data?.continueLearning ?? [];
  const recentlyViewed = data?.recentlyViewed ?? [];
  const distribution = data?.progressDistribution ?? { labels: [], data: [] };

  const statCards = stats
    ? [
        { label: 'Enrolled courses', value: stats.totalEnrolled, color: 'text-brand-600 dark:text-brand-400' },
        { label: 'Completed', value: stats.completed, color: 'text-emerald-600 dark:text-emerald-400' },
        { label: 'In progress', value: stats.inProgress, color: 'text-amber-600 dark:text-amber-400' },
        { label: 'Not started', value: stats.notStarted, color: 'text-slate-500 dark:text-slate-400' },
      ]
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Welcome back, {user?.name?.split(' ')[0]}
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Here is what is happening with your learning today.
        </p>
      </div>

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

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Continue learning</h2>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {continueLearning.length === 0 && (
                <div className="px-6 py-12 text-center">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    No courses in progress yet.
                  </p>
                  <Link to="/courses" className="mt-4 inline-block">
                    <Button size="sm">Browse courses</Button>
                  </Link>
                </div>
              )}
              {continueLearning.map((item) =>
                item.course ? (
                  <Link
                    key={item.id}
                    to={`/learn/${item.course.slug}`}
                    className="flex items-center gap-4 px-6 py-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                      {item.course.thumbnail && (
                        <img src={item.course.thumbnail} alt={item.course.title} className="h-full w-full object-cover" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {item.course.title}
                      </p>
                      <div className="mt-2 flex items-center gap-3">
                        <ProgressBar value={item.progressPercent} className="h-1.5 flex-1" />
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {item.progressPercent}%
                        </span>
                      </div>
                    </div>
                    <span className="shrink-0 text-sm text-brand-600 dark:text-brand-400">Continue →</span>
                  </Link>
                ) : null
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Progress overview</h2>
            <BarChart labels={distribution.labels} data={distribution.data} className="mt-5" />
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Recently viewed</h2>
            <div className="mt-4 space-y-3">
              {recentlyViewed.length === 0 && (
                <p className="text-sm text-slate-500 dark:text-slate-400">Nothing here yet.</p>
              )}
              {recentlyViewed.map((item) =>
                item.course ? (
                  <Link
                    key={item.id}
                    to={`/courses/${item.course.slug}`}
                    className="block text-sm text-slate-600 transition-colors hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-400"
                  >
                    {item.course.title}
                  </Link>
                ) : null
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
