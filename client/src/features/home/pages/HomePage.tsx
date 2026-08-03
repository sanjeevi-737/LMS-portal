import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import { useCategories, useCourses } from '@/features/catalog/hooks';
import { CourseCard } from '@/components/CourseCard';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';

export const HomePage = () => {
  const { isAuthenticated } = useAuth();
  const { data: featured } = useCourses({ sort: 'popular', limit: 4 });
  const { data: categories } = useCategories();

  return (
    <div>
      <section className="bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-24 text-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          >
            <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              Learn anything, anywhere.
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-lg text-white/80">
              Explore expert-led courses across development, design, business and more. Track your
              progress and earn certificates.
            </p>
            <div className="mt-8 flex justify-center gap-3">
              <Link to="/courses">
                <Button size="lg" className="bg-white text-brand-700 hover:bg-brand-50">
                  Browse courses
                </Button>
              </Link>
              {!isAuthenticated && (
                <Link to="/register">
                  <Button
                    size="lg"
                    variant="secondary"
                    className="border-white/30 bg-transparent text-white ring-white/40 hover:bg-white/10 dark:bg-transparent dark:text-white"
                  >
                    Create free account
                  </Button>
                </Link>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Popular courses
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              The courses students are enrolling in right now.
            </p>
          </div>
          <Link
            to="/courses"
            className="text-sm font-medium text-brand-600 hover:text-brand-500 dark:text-brand-400"
          >
            View all →
          </Link>
        </div>
        {featured ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.courses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : (
          <div className="flex justify-center py-16">
            <Spinner className="h-8 w-8 text-brand-600" />
          </div>
        )}
      </section>

      {categories && categories.length > 0 && (
        <section className="border-t border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto max-w-7xl px-4">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Explore categories
            </h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  to={`/courses?category=${category.id}`}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-5 transition-colors hover:border-brand-300 hover:bg-brand-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-brand-500/50 dark:hover:bg-brand-500/10"
                >
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold text-white"
                    style={{ backgroundColor: category.color }}
                  >
                    {category.name.charAt(0)}
                  </div>
                  <p className="mt-3 font-semibold text-slate-900 dark:text-white">{category.name}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {category.courseCount} courses
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
