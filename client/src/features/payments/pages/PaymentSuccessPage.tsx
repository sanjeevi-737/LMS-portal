import { Link, useSearchParams } from 'react-router-dom';
import { useCourse } from '@/features/catalog/hooks';
import { useMyEnrollments } from '@/features/learning/hooks';
import { useOrderForCourse } from '@/features/payments/hooks';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';

const CheckIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 6L9 17l-5-5" />
  </svg>
);

export const PaymentSuccessPage = () => {
  const [searchParams] = useSearchParams();
  const slug = searchParams.get('courseSlug') ?? '';
  const { data: course, isLoading: courseLoading, isError } = useCourse(slug);
  const courseId = course?.id ?? '';
  const { data: order } = useOrderForCourse(courseId, { refetchInterval: 3000 });
  const { data: enrollments } = useMyEnrollments();

  if (courseLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }

  if (isError || !course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">Course not found</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          We could not find the course for this payment.
        </p>
        <Link to="/courses" className="mt-6 inline-block">
          <Button variant="secondary">Back to catalog</Button>
        </Link>
      </div>
    );
  }

  const enrolled = (enrollments ?? []).some(
    (enrollment) =>
      enrollment.course && typeof enrollment.course === 'object' && enrollment.course.id === course.id
  );
  const paid = order?.status === 'paid' || enrolled;

  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      {paid ? (
        <>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
            <CheckIcon className="h-8 w-8" />
          </div>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Payment successful!
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            You are now enrolled in <span className="font-medium text-slate-700 dark:text-slate-200">{course.title}</span>.
            Happy learning!
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to={`/learn/${course.slug}`}>
              <Button className="w-full sm:w-auto">Start learning</Button>
            </Link>
            <Link to={`/courses/${course.slug}`}>
              <Button variant="secondary" className="w-full sm:w-auto">
                View course details
              </Button>
            </Link>
          </div>
        </>
      ) : (
        <>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
            <Spinner className="h-8 w-8" />
          </div>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Confirming your payment
          </h1>
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            We are finalizing your enrollment. This usually takes a few seconds — hang tight.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to={`/courses/${course.slug}`}>
              <Button variant="secondary" className="w-full sm:w-auto">
                Back to course
              </Button>
            </Link>
          </div>
        </>
      )}
    </div>
  );
};
