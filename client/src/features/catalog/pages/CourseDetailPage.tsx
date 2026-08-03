import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { clsx } from 'clsx';
import { useAuth } from '@/hooks/useAuth';
import { useCourse, useCourseReviews, useSubmitReview } from '@/features/catalog/hooks';
import { useEnroll } from '@/features/learning/hooks';
import { useCheckout, useOrderForCourse } from '@/features/payments/hooks';
import { useWishlist, useWishlistToggle } from '@/features/wishlist/hooks';
import { RatingStars } from '@/components/RatingStars';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Spinner } from '@/components/ui/Spinner';
import { formatDuration, formatPrice } from '@/utils/format';
import type { CourseLesson } from '@/types/course';

const LESSON_TYPE_LABELS: Record<string, string> = {
  video: 'Video',
  text: 'Text',
  pdf: 'PDF',
  quiz: 'Quiz',
  assignment: 'Assignment',
};

const LockIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2" />
    <path d="M7 11V7a5 5 0 0110 0v4" />
  </svg>
);

const PlayIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 3l14 9-14 9V3z" />
  </svg>
);

const CheckIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 6L9 17l-5-5" />
  </svg>
);

const HeartIcon = ({ filled, className }: { filled: boolean; className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0016.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 002 8.5c0 2.3 1.5 4.05 3 5.5l7 7z" />
  </svg>
);

const PreviewContent = ({ lesson }: { lesson: CourseLesson }) => {
  if (lesson.videoUrl) {
    return (
      <div className="aspect-video overflow-hidden rounded-lg bg-slate-950">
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
  if (lesson.content) {
    return (
      <p className="whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">{lesson.content}</p>
    );
  }
  return null;
};

export const CourseDetailPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { data: course, isLoading, isError } = useCourse(slug ?? '');
  const { data: wishlist } = useWishlist(isAuthenticated);
  const { data: reviews } = useCourseReviews(course?.id ?? '');
  const enrollMutation = useEnroll();
  const checkoutMutation = useCheckout();
  const { data: courseOrder } = useOrderForCourse(course?.id ?? '', {
    enabled: isAuthenticated && Boolean(course && !course.isFree),
  });
  const hasPaidOrder = courseOrder?.status === 'paid';
  const orderPending = courseOrder?.status === 'pending';
  const wishlistMutation = useWishlistToggle();
  const reviewMutation = useSubmitReview();

  const [openModules, setOpenModules] = useState<string[]>([]);
  const [previewLessonId, setPreviewLessonId] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [couponCode, setCouponCode] = useState('');

  useEffect(() => {
    if (course && openModules.length === 0 && course.modules.length > 0) {
      setOpenModules([course.modules[0].id]);
    }
  }, [course, openModules.length]);

  useEffect(() => {
    if (course?.myReview) {
      setRating(course.myReview.rating);
      setComment(course.myReview.comment);
    }
  }, [course?.myReview]);

  if (isLoading) {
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
          This course may be unpublished or removed.
        </p>
        <Link to="/courses" className="mt-6 inline-block">
          <Button variant="secondary">Back to catalog</Button>
        </Link>
      </div>
    );
  }

  const wishlisted = wishlist?.some((item) => item.course?.id === course.id) ?? false;

  const handleEnroll = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (!course.isFree) {
      try {
        const { checkoutUrl } = await checkoutMutation.mutateAsync({ courseId: course.id, couponCode });
        window.location.assign(checkoutUrl);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Could not start checkout');
      }
      return;
    }
    try {
      await enrollMutation.mutateAsync(course.id);
      toast.success('Enrolled! Start learning now.');
      navigate(`/learn/${course.slug}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Enrollment failed');
    }
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    await wishlistMutation.mutateAsync({ courseId: course.id, remove: wishlisted });
    toast.success(wishlisted ? 'Removed from wishlist' : 'Added to wishlist');
  };

  const toggleModule = (moduleId: string) => {
    setOpenModules((current) =>
      current.includes(moduleId)
        ? current.filter((id) => id !== moduleId)
        : [...current, moduleId]
    );
  };

  const handleLessonClick = (lesson: CourseLesson) => {
    if (course.isEnrolled) {
      navigate(`/learn/${course.slug}?lesson=${lesson.id}`);
      return;
    }
    if (lesson.isPreview) {
      setPreviewLessonId((current) => (current === lesson.id ? null : lesson.id));
    }
  };

  const handleSubmitReview = async () => {
    if (rating < 1) {
      toast.error('Please select a star rating');
      return;
    }
    try {
      await reviewMutation.mutateAsync({ courseId: course.id, rating, comment });
      toast.success('Thanks for your review!');
      setReviewOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save review');
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900">
      <div className="bg-gradient-to-br from-brand-600 to-brand-800 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12">
          <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="slate" className="bg-white/15 text-white dark:bg-white/15 dark:text-white">
                  {course.category?.name ?? 'Course'}
                </Badge>
                <Badge variant="slate" className="bg-white/15 text-white dark:bg-white/15 dark:text-white">
                  {course.level}
                </Badge>
                {course.isFree && (
                  <Badge variant="green" className="bg-white/15 text-white dark:bg-white/15 dark:text-white">
                    Free
                  </Badge>
                )}
              </div>
              <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
                {course.title}
              </h1>
              <p className="mt-3 max-w-2xl text-base text-white/80">{course.shortDescription}</p>
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-white/90">
                <RatingStars rating={course.averageRating} count={course.ratingCount} className="text-white" />
                <span>{course.enrollmentCount.toLocaleString()} students</span>
                <span>{course.totalLessons} lessons</span>
                <span>{formatDuration(course.totalDuration)}</span>
                <span>{course.language}</span>
              </div>
              <div className="mt-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-sm font-bold">
                  {course.instructor?.name?.charAt(0).toUpperCase() ?? 'I'}
                </div>
                <div>
                  <p className="text-sm font-medium">Created by</p>
                  <p className="text-sm text-white/80">{course.instructor?.name ?? 'LMS Instructor'}</p>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl bg-white shadow-xl dark:bg-slate-800">
              <div className="aspect-video bg-slate-100 dark:bg-slate-700">
                {course.thumbnail ? (
                  <img src={course.thumbnail} alt={course.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-500 to-brand-700">
                    <span className="text-4xl font-bold text-white">
                      {course.title.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
              </div>
              <div className="p-6">
                <p className="text-3xl font-bold text-slate-900 dark:text-white">
                  {formatPrice(course.price, course.isFree)}
                </p>
                <div className="mt-4 space-y-3">
                  {course.isEnrolled || hasPaidOrder ? (
                    <Link to={`/learn/${course.slug}`} className="block">
                      <Button className="w-full" size="lg">
                        Continue learning
                      </Button>
                    </Link>
                  ) : orderPending ? (
                    <Button className="w-full" size="lg" disabled>
                      Payment processing...
                    </Button>
                  ) : (
                    <Button
                      className="w-full"
                      size="lg"
                      onClick={handleEnroll}
                      loading={course.isFree ? enrollMutation.isPending : checkoutMutation.isPending}
                    >
                      {course.isFree
                        ? isAuthenticated
                          ? 'Enroll now'
                          : 'Enroll to get started'
                        : 'Buy now'}
                    </Button>
                  )}
                  {!course.isFree && !course.isEnrolled && !hasPaidOrder && !orderPending && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50">
                      <div className="flex gap-2">
                        <input
                          value={couponCode}
                          onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                          placeholder="Coupon code"
                          aria-label="Coupon code"
                          className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm uppercase text-slate-900 shadow-sm transition-colors placeholder:normal-case placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                        />
                        {couponCode && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="md"
                            onClick={() => setCouponCode('')}
                            className="shrink-0"
                          >
                            Clear
                          </Button>
                        )}
                      </div>
                      <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                        Applied at checkout before payment. Discount is shown in Stripe.
                      </p>
                    </div>
                  )}
                  {!course.isFree && (
                    <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <LockIcon className="h-3.5 w-3.5" />
                      This course uses secure Stripe payments
                    </p>
                  )}
                  <Button variant="secondary" className="w-full" onClick={handleWishlist}>
                    <HeartIcon filled={wishlisted} className="h-4 w-4" />
                    {wishlisted ? 'Saved to wishlist' : 'Add to wishlist'}
                  </Button>
                </div>
                <div className="mt-6 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
                  <p className="flex justify-between">
                    <span>Course content</span>
                    <span className="font-medium">{course.totalLessons} lessons</span>
                  </p>
                  <p className="flex justify-between">
                    <span>Duration</span>
                    <span className="font-medium">{formatDuration(course.totalDuration)}</span>
                  </p>
                  <p className="flex justify-between">
                    <span>Level</span>
                    <span className="font-medium capitalize">{course.level}</span>
                  </p>
                  <p className="flex justify-between">
                    <span>Language</span>
                    <span className="font-medium">{course.language}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid gap-12 lg:grid-cols-[1fr_380px]">
          <div className="space-y-10">
            {course.description && (
              <section>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">About this course</h2>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {course.description}
                </p>
              </section>
            )}

            {course.outcomes.length > 0 && (
              <section>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">What you&apos;ll learn</h2>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {course.outcomes.map((outcome, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
                      <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {course.requirements.length > 0 && (
              <section>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Requirements</h2>
                <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-slate-600 dark:text-slate-300">
                  {course.requirements.map((requirement, index) => (
                    <li key={index}>{requirement}</li>
                  ))}
                </ul>
              </section>
            )}

            <section>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Course curriculum</h2>
              <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700">
                {course.modules.map((module) => {
                  const isOpen = openModules.includes(module.id);
                  return (
                    <div key={module.id} className="border-b border-slate-200 last:border-b-0 dark:border-slate-700">
                      <button
                        onClick={() => toggleModule(module.id)}
                        className="flex w-full items-center justify-between bg-slate-50 px-5 py-4 text-left transition-colors hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            {module.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {module.lessons.length} lessons
                          </p>
                        </div>
                        <svg
                          className={clsx('h-4 w-4 text-slate-400 transition-transform', isOpen && 'rotate-180')}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M6 9l6 6 6-6" />
                        </svg>
                      </button>
                      {isOpen && (
                        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                          {module.lessons.map((lesson) => {
                            const locked = !course.isEnrolled && !lesson.isPreview;
                            return (
                              <li key={lesson.id}>
                                <button
                                  onClick={() => handleLessonClick(lesson)}
                                  disabled={locked}
                                  className={clsx(
                                    'flex w-full items-center gap-3 px-5 py-3 text-left transition-colors',
                                    locked
                                      ? 'cursor-not-allowed text-slate-400 dark:text-slate-500'
                                      : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                                  )}
                                >
                                  {locked ? (
                                    <LockIcon className="h-4 w-4 shrink-0 text-slate-400" />
                                  ) : (
                                    <PlayIcon className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
                                  )}
                                  <span className="flex-1 text-sm">{lesson.title}</span>
                                  {lesson.isPreview && (
                                    <Badge variant="brand" className="shrink-0">
                                      Preview
                                    </Badge>
                                  )}
                                  <span className="shrink-0 text-xs text-slate-400">
                                    {LESSON_TYPE_LABELS[lesson.type]} · {formatDuration(lesson.duration)}
                                  </span>
                                </button>
                                {lesson.isPreview && previewLessonId === lesson.id && (
                                  <div className="border-t border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
                                    <PreviewContent lesson={lesson} />
                                  </div>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Student reviews</h2>
              {course.isEnrolled && (
                <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
                  {!reviewOpen ? (
                    <Button variant="secondary" size="sm" onClick={() => setReviewOpen(true)}>
                      {course.myReview ? 'Edit your review' : 'Write a review'}
                    </Button>
                  ) : (
                    <div>
                      <div className="mb-3 flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            onClick={() => setRating(star)}
                            aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                            className="text-2xl leading-none text-amber-400 transition-transform hover:scale-110"
                          >
                            {star <= rating ? '?' : '?'}
                          </button>
                        ))}
                      </div>
                      <Textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Share what you learned…"
                        rows={3}
                      />
                      <div className="mt-3 flex gap-2">
                        <Button size="sm" onClick={handleSubmitReview} loading={reviewMutation.isPending}>
                          {course.myReview ? 'Update review' : 'Submit review'}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setReviewOpen(false)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
              <div className="mt-4 space-y-4">
                {(reviews ?? []).length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">No reviews yet.</p>
                ) : (
                  (reviews ?? []).map((review) => (
                    <div key={review.id} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-xs font-medium text-white">
                            {review.student?.name?.charAt(0).toUpperCase() ?? 'U'}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-white">
                              {review.student?.name ?? 'Anonymous'}
                            </p>
                            <p className="text-xs text-slate-400">
                              {new Date(review.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                            </p>
                          </div>
                        </div>
                        <RatingStars rating={review.rating} />
                      </div>
                      {review.comment && (
                        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                          {review.comment}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-24 space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  This course includes
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                  <li>{course.totalLessons} on-demand lessons</li>
                  <li>{formatDuration(course.totalDuration)} of content</li>
                  <li>Access on any device</li>
                  <li>Certificate of completion</li>
                </ul>
              </div>
              {course.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {course.tags.map((tag) => (
                    <Badge key={tag} variant="slate">
                      #{tag}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};


