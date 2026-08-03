import { Link } from 'react-router-dom';
import type { CourseCardData } from '@/types/course';
import { RatingStars } from './RatingStars';
import { Badge } from './ui/Badge';
import { formatDuration, formatPrice } from '@/utils/format';

export const CourseCard = ({ course }: { course: CourseCardData }) => (
  <Link
    to={`/courses/${course.slug}`}
    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition-shadow hover:shadow-lg dark:border-slate-800 dark:bg-slate-900"
  >
    <div className="relative aspect-video overflow-hidden bg-slate-100 dark:bg-slate-800">
      {course.thumbnail ? (
        <img
          src={course.thumbnail}
          alt={course.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-500 to-brand-700">
          <span className="text-3xl font-bold text-white">
            {course.title.charAt(0).toUpperCase()}
          </span>
        </div>
      )}
      <div className="absolute left-3 top-3 flex gap-1.5">
        <Badge variant="slate" className="bg-white/90 backdrop-blur dark:bg-slate-900/90">
          {course.level}
        </Badge>
        {course.category && (
          <Badge variant="brand" className="bg-white/90 backdrop-blur dark:bg-slate-900/90">
            {course.category.name}
          </Badge>
        )}
      </div>
    </div>
    <div className="flex flex-1 flex-col p-4">
      <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900 group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-400">
        {course.title}
      </h3>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        {course.instructor?.name ?? 'LMS Instructor'}
      </p>
      <div className="mt-2 flex items-center justify-between">
        <RatingStars rating={course.averageRating} count={course.ratingCount} />
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {course.totalLessons} lessons · {formatDuration(course.totalDuration)}
        </p>
        <p className="text-sm font-bold text-slate-900 dark:text-white">
          {formatPrice(course.price, course.isFree)}
        </p>
      </div>
    </div>
  </Link>
);
