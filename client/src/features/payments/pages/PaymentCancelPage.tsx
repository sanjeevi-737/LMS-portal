import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

export const PaymentCancelPage = () => {
  const [searchParams] = useSearchParams();
  const slug = searchParams.get('courseSlug') ?? '';

  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
        <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M15 9l-6 6M9 9l6 6" />
        </svg>
      </div>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
        Payment cancelled
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
        No charges were made. You can head back to the course and try again whenever you are ready.
      </p>
      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link to={slug ? `/courses/${slug}` : '/courses'}>
          <Button className="w-full sm:w-auto">Back to course</Button>
        </Link>
        <Link to="/courses">
          <Button variant="secondary" className="w-full sm:w-auto">
            Browse all courses
          </Button>
        </Link>
      </div>
    </div>
  );
};
