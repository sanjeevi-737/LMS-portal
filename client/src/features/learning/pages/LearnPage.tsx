import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { clsx } from 'clsx';
import { useLearnCourse } from '@/features/catalog/hooks';
import { useUpdateProgress } from '@/features/learning/hooks';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ProgressBar';
import { Spinner } from '@/components/ui/Spinner';
import { formatDuration } from '@/utils/format';
import type { CourseLesson, CourseModule } from '@/types/course';

const CheckIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 6L9 17l-5-5" />
  </svg>
);

const LockIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2" />
    <path d="M7 11V7a5 5 0 0110 0v4" />
  </svg>
);

interface FlatLesson {
  moduleId: string;
  moduleTitle: string;
  lesson: CourseLesson;
}

const flattenLessons = (modules: CourseModule[]): FlatLesson[] =>
  modules.flatMap((module) =>
    (module.lessons || []).map((lesson) => ({
      moduleId: module.id,
      moduleTitle: module.title,
      lesson,
    }))
  );

const LessonContent = ({ lesson }: { lesson: CourseLesson }) => {
  if (lesson.type === 'video' && lesson.videoUrl) {
    return (
      <div className="aspect-video overflow-hidden rounded-xl bg-slate-950 shadow-card">
        <iframe
          src={lesson.videoUrl}
          title={lesson.title}
          className="h-full w-full"
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        />
      </div>
    );
  }
  if (lesson.type === 'pdf') {
    return (
      <div className="space-y-4">
        {lesson.resourceUrl ? (
          <>
            <div className="aspect-video overflow-hidden rounded-xl bg-slate-950 shadow-card">
              <iframe src={lesson.resourceUrl} title={lesson.title} className="h-full w-full" />
            </div>
            <a
              href={lesson.resourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-sm font-medium text-brand-600 hover:text-brand-500 dark:text-brand-400"
            >
              Open resource in new tab →
            </a>
          </>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">No PDF attached to this lesson.</p>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {lesson.content && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-700 dark:bg-slate-800">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {lesson.content}
          </p>
        </div>
      )}
      {lesson.resourceUrl && (
        <a
          href={lesson.resourceUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 text-sm font-medium text-brand-600 hover:text-brand-500 dark:text-brand-400"
        >
          Download resource →
        </a>
      )}
      {!lesson.content && !lesson.resourceUrl && (
        <p className="text-sm text-slate-500 dark:text-slate-400">No content for this lesson yet.</p>
      )}
    </div>
  );
};

export const LearnPage = () => {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { data, isLoading, isError } = useLearnCourse(slug ?? '');
  const updateProgress = useUpdateProgress();

  const course = data?.course;
  const enrollment = data?.enrollment;
  const allLessons = useMemo(() => (course ? flattenLessons(course.modules) : []), [course]);

  const selectedLessonId = searchParams.get('lesson');
  const selected = selectedLessonId
    ? allLessons.find((item) => item.lesson.id === selectedLessonId)
    : undefined;

  useEffect(() => {
    if (!course || !enrollment || selected) return;
    const lastLesson = enrollment.lastLessonId
      ? allLessons.find((item) => item.lesson.id === enrollment.lastLessonId)
      : undefined;
    const firstIncomplete = allLessons.find(
      (item) => !enrollment.completedLessons.includes(item.lesson.id)
    );
    const defaultLesson = lastLesson ?? firstIncomplete ?? allLessons[0];
    if (defaultLesson) {
      setSearchParams({ lesson: defaultLesson.lesson.id }, { replace: true });
    }
  }, [course, enrollment, selected, allLessons, setSearchParams]);

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }

  if (isError || !course || !enrollment) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">Course unavailable</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          You need to enroll in this course to access the learning view.
        </p>
        <Link to={slug ? `/courses/${slug}` : '/courses'} className="mt-6 inline-block">
          <Button variant="secondary">Go to course page</Button>
        </Link>
      </div>
    );
  }

  const completedIds = enrollment.completedLessons;
  const completedCount = allLessons.filter((item) => completedIds.includes(item.lesson.id)).length;
  const selectedIndex = selected ? allLessons.findIndex((item) => item.lesson.id === selected.lesson.id) : -1;
  const prevLesson = selectedIndex > 0 ? allLessons[selectedIndex - 1] : undefined;
  const nextLesson = selectedIndex >= 0 && selectedIndex < allLessons.length - 1 ? allLessons[selectedIndex + 1] : undefined;
  const isCompleted = selected ? completedIds.includes(selected.lesson.id) : false;

  const goToLesson = (lessonId: string) => {
    setSearchParams({ lesson: lessonId });
    setSidebarOpen(false);
  };

  const handleMarkComplete = async () => {
    if (!selected) return;
    await updateProgress.mutateAsync({ courseId: course.id, lessonId: selected.lesson.id });
    if (nextLesson) {
      goToLesson(nextLesson.lesson.id);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <Link
            to={`/courses/${course.slug}`}
            className="text-sm font-medium text-brand-600 hover:text-brand-500 dark:text-brand-400"
          >
            ← {course.title}
          </Link>
          <div className="mt-2 flex items-center gap-3">
            <h1 className="truncate text-lg font-semibold text-slate-900 dark:text-white">
              {selected?.moduleTitle} · {selected?.lesson.title}
            </h1>
            <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setSidebarOpen((v) => !v)}>
              Curriculum
            </Button>
          </div>
        </div>
        <div className="w-full sm:w-64">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Course progress</span>
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {completedCount}/{allLessons.length} · {enrollment.progressPercent}%
            </span>
          </div>
          <ProgressBar value={enrollment.progressPercent} className="mt-1.5" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside
          className={clsx(
            'overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900',
            sidebarOpen ? 'block' : 'hidden lg:block'
          )}
        >
          <div className="max-h-[calc(100vh-140px)] overflow-y-auto p-3">
            {course.modules.map((module) => (
              <div key={module.id} className="mb-2">
                <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {module.title}
                </p>
                <ul className="space-y-0.5">
                  {module.lessons.map((lesson) => {
                    const isCurrent = selected?.lesson.id === lesson.id;
                    const isDone = completedIds.includes(lesson.id);
                    return (
                      <li key={lesson.id}>
                        <button
                          onClick={() => goToLesson(lesson.id)}
                          className={clsx(
                            'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                            isCurrent
                              ? 'bg-brand-50 font-medium text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                          )}
                        >
                          {isDone ? (
                            <CheckIcon className="h-4 w-4 shrink-0 text-emerald-500" />
                          ) : (
                            <LockIcon className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                          )}
                          <span className="flex-1 truncate">{lesson.title}</span>
                          <span className="shrink-0 text-xs text-slate-400">
                            {formatDuration(lesson.duration)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </aside>

        <div className="min-w-0">
          {selected ? (
            <>
              <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
                <p className="text-sm font-medium capitalize text-slate-700 dark:text-slate-200">
                  {selected.lesson.type} lesson
                </p>
                <Button
                  size="sm"
                  onClick={handleMarkComplete}
                  loading={updateProgress.isPending}
                  disabled={isCompleted}
                  variant={isCompleted ? 'secondary' : 'primary'}
                >
                  {isCompleted ? 'Completed' : 'Mark complete'}
                </Button>
              </div>
              <LessonContent lesson={selected.lesson} />
              <div className="mt-6 flex items-center justify-between">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!prevLesson}
                  onClick={() => prevLesson && goToLesson(prevLesson.lesson.id)}
                >
                  ← Previous
                </Button>
                {nextLesson ? (
                  <Button size="sm" onClick={() => goToLesson(nextLesson.lesson.id)}>
                    Next lesson →
                  </Button>
                ) : (
                  <Link to={`/courses/${course.slug}`}>
                    <Button size="sm" variant="secondary">
                      Course complete — view details
                    </Button>
                  </Link>
                )}
              </div>
            </>
          ) : (
            <div className="flex min-h-[40vh] items-center justify-center">
              <Spinner className="h-8 w-8 text-brand-600" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

