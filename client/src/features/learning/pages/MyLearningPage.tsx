import { Link } from 'react-router-dom';
import { useMyEnrollments } from '@/features/learning/hooks';
import { ProgressBar } from '@/components/ProgressBar';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { formatDuration } from '@/utils/format';
import type { EnrollmentCourseSummary } from '@/types/course';

const getCourse = (enrollment: { course?: EnrollmentCourseSummary | string | null }): EnrollmentCourseSummary | null =>
  enrollment.course && typeof enrollment.course === 'object' ? enrollment.course : null;

export const MyLearningPage = () => {
  const { data: enrollments, isLoading } = useMyEnrollments();

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }

  const courses = (enrollments ?? []).map((enrollment) => ({
    enrollment,
    course: getCourse(enrollment),
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
        My learning
      </h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        Continue where you left off and track your progress.
      </p>

      {courses.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No enrollments yet</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Browse the catalog and start your first course.
          </p>
          <Link to="/courses" className="mt-6 inline-block">
            <Button>Explore courses</Button>
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {courses.map(({ enrollment, course }) =>
            course ? (
              <div
                key={enrollment.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="relative aspect-video bg-slate-100 dark:bg-slate-800">
                  {course.thumbnail ? (
                    <img src={course.thumbnail} alt={course.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-500 to-brand-700">
                      <span className="text-3xl font-bold text-white">{course.title.charAt(0)}</span>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-3">
                    <p className="text-xs font-medium text-white">
                      {enrollment.progressPercent}% complete
                    </p>
                    <ProgressBar value={enrollment.progressPercent} className="mt-1 h-1.5 bg-white/25" barClassName="bg-white" />
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900 dark:text-white">
                    {course.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {course.instructor?.name ?? 'LMS Instructor'} · {course.totalLessons} lessons ·{' '}
                    {formatDuration(course.totalDuration)}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <Link to={`/learn/${course.slug}`} className="flex-1">
                      <Button className="w-full" size="sm">
                        {enrollment.progressPercent >= 100 ? 'Review course' : 'Continue learning'}
                      </Button>
                    </Link>
                    <Link to={`/courses/${course.slug}`}>
                      <Button variant="secondary" size="sm">
                        Details
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            ) : null
          )}
        </div>
      )}
    </div>
  );
};
