import { Spinner } from './ui/Spinner';

export const FullPageLoader = () => (
  <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
    <Spinner className="h-8 w-8 text-brand-600" />
  </div>
);
