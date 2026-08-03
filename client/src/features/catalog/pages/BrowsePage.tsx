import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { clsx } from 'clsx';
import { useCategories, useCourses } from '@/features/catalog/hooks';
import { CourseCard } from '@/components/CourseCard';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'popular', label: 'Most popular' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
];

const LEVEL_OPTIONS = [
  { value: '', label: 'All levels' },
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const PRICE_OPTIONS = [
  { value: '', label: 'Any price' },
  { value: 'free', label: 'Free' },
  { value: 'paid', label: 'Paid' },
];

const RATING_OPTIONS = [
  { value: '', label: 'Any rating' },
  { value: '4.5', label: '4.5 & up' },
  { value: '4', label: '4.0 & up' },
  { value: '3', label: '3.0 & up' },
];

export const BrowsePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [showFilters, setShowFilters] = useState(false);

  const category = searchParams.get('category') ?? '';
  const subcategory = searchParams.get('subcategory') ?? '';
  const level = searchParams.get('level') ?? '';
  const price = searchParams.get('price') ?? '';
  const rating = searchParams.get('rating') ?? '';
  const sort = searchParams.get('sort') ?? 'newest';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === '') next.delete(key);
      else next.set(key, value);
    });
    next.set('page', '1');
    setSearchParams(next);
  };

  useEffect(() => {
    if (search === (searchParams.get('q') ?? '')) return;
    const timer = setTimeout(() => {
      updateParams({ q: search || null });
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: categories } = useCategories();
  const { data, isLoading, isFetching } = useCourses({
    q: searchParams.get('q') ?? undefined,
    category: category || undefined,
    subcategory: subcategory || undefined,
    level: (level as 'beginner' | 'intermediate' | 'advanced') || undefined,
    price: (price as 'free' | 'paid') || undefined,
    rating: rating ? Number(rating) : undefined,
    sort: sort || undefined,
    page,
    limit: 12,
  });

  const courses = data?.courses ?? [];
  const pagination = data?.pagination;
  const selectedCategory = categories?.find((c) => c.id === category);

  const changePage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(nextPage));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Browse courses
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Find the right course for your goals, from beginner to advanced.
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses, topics or tags…"
            className="block w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 pl-10 text-sm text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          <svg
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
        </div>
        <div className="flex gap-3">
          <Select
            aria-label="Sort by"
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value || null })}
            className="w-48"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Button variant="secondary" className="lg:hidden" onClick={() => setShowFilters((v) => !v)}>
            Filters
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className={clsx('space-y-6', showFilters ? 'block' : 'hidden lg:block')}>
          <div>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Categories
            </h3>
            <div className="space-y-1">
              <button
                onClick={() => updateParams({ category: null, subcategory: null })}
                className={clsx(
                  'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors',
                  category === ''
                    ? 'bg-brand-50 font-medium text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                )}
              >
                <span>All categories</span>
              </button>
              {categories?.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => updateParams({ category: cat.id, subcategory: null })}
                  className={clsx(
                    'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors',
                    category === cat.id
                      ? 'bg-brand-50 font-medium text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  )}
                >
                  <span>{cat.name}</span>
                  <span className="text-xs text-slate-400">{cat.courseCount}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <Select
              label="Subcategory"
              value={subcategory}
              onChange={(e) => updateParams({ subcategory: e.target.value || null })}
              disabled={!selectedCategory || selectedCategory.subcategories.length === 0}
            >
              <option value="">All subcategories</option>
              {selectedCategory?.subcategories.map((sub) => (
                <option key={sub.slug} value={sub.name}>
                  {sub.name}
                </option>
              ))}
            </Select>
            <Select label="Level" value={level} onChange={(e) => updateParams({ level: e.target.value || null })}>
              {LEVEL_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <Select label="Price" value={price} onChange={(e) => updateParams({ price: e.target.value || null })}>
              {PRICE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <Select label="Rating" value={rating} onChange={(e) => updateParams({ rating: e.target.value || null })}>
              {RATING_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
        </aside>

        <div>
          {isLoading ? (
            <div className="flex justify-center py-24">
              <Spinner className="h-8 w-8 text-brand-600" />
            </div>
          ) : courses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center dark:border-slate-700 dark:bg-slate-900">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No courses found</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Try adjusting your search or filters.
              </p>
            </div>
          ) : (
            <>
              <div
                className={clsx(
                  'grid gap-5 sm:grid-cols-2 xl:grid-cols-3',
                  isFetching && !isLoading && 'opacity-60 transition-opacity'
                )}
              >
                {courses.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
              {pagination && pagination.pages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-4">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => changePage(page - 1)}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    Page {pagination.page} of {pagination.pages}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= pagination.pages}
                    onClick={() => changePage(page + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
