import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useWishlist, useWishlistToggle } from '@/features/wishlist/hooks';
import { CourseCard } from '@/components/CourseCard';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';

const TrashIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6" />
  </svg>
);

export const WishlistPage = () => {
  const { data: items, isLoading } = useWishlist(true);
  const toggleMutation = useWishlistToggle();

  const handleRemove = async (courseId: string) => {
    try {
      await toggleMutation.mutateAsync({ courseId, remove: true });
      toast.success('Removed from wishlist');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not remove from wishlist');
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }

  const wishlist = (items ?? []).filter((item) => item.course !== null);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">Wishlist</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        Courses you saved for later.
      </p>

      {wishlist.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Your wishlist is empty</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Save courses you are interested in and find them here.
          </p>
          <Link to="/courses" className="mt-6 inline-block">
            <Button>Browse courses</Button>
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {wishlist.map((item) => (
            <div key={item.id} className="group relative">
              <CourseCard course={item.course!} />
              <button
                onClick={() => handleRemove(item.course!.id)}
                aria-label={`Remove ${item.course!.title} from wishlist`}
                className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-500 opacity-0 shadow-sm transition-opacity hover:text-red-600 focus:opacity-100 group-hover:opacity-100 dark:bg-slate-900/90 dark:text-slate-300"
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};