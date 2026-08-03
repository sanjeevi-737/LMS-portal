import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useInstructorCourses, useCreateCourse, useDeleteCourse, usePublishCourse } from '@/features/instructor/hooks';
import { useCategories } from '@/features/catalog/hooks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { formatPrice } from '@/utils/format';
import { getErrorDetails } from '@/api/errors';

const statusVariant = (status: string) => {
  if (status === 'published') return 'green' as const;
  if (status === 'draft') return 'amber' as const;
  return 'slate' as const;
};

export const InstructorCoursesPage = () => {
  const navigate = useNavigate();
  const { data: courses, isLoading } = useInstructorCourses();
  const { data: categories } = useCategories();
  const createCourse = useCreateCourse();
  const deleteCourse = useDeleteCourse();
  const publishCourse = usePublishCourse();

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');

  const handleCreate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!title.trim() || !categoryId) {
      toast.error('Provide a title and category');
      return;
    }
    try {
      const course = await createCourse.mutateAsync({ title: title.trim(), category: categoryId });
      toast.success('Course created');
      navigate(`/instructor/courses/${course.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not create course');
    }
  };

  const handleDelete = async (courseId: string) => {
    if (!window.confirm('Delete this course? This cannot be undone.')) return;
    try {
      await deleteCourse.mutateAsync(courseId);
      toast.success('Course deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete course');
    }
  };

  const handlePublish = async (courseId: string) => {
    try {
      await publishCourse.mutateAsync(courseId);
      toast.success('Course published!');
    } catch (err) {
      const details = getErrorDetails(err);
      if (details.errors.length > 0) {
        details.errors.forEach((error) => toast.error(error.message));
      } else {
        toast.error(details.message);
      }
    }
  };

  return (
    <div>
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Create a new course</h2>
        <form onSubmit={handleCreate} className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Course title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. The Complete JavaScript Course"
            />
          </div>
          <div className="sm:w-64">
            <Select label="Category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">Select a category</option>
              {categories?.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </div>
          <Button type="submit" loading={createCourse.isPending}>
            Create
          </Button>
        </form>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Spinner className="h-8 w-8 text-brand-600" />
        </div>
      ) : (courses ?? []).length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No courses yet</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Create your first course above.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {(courses ?? []).map((course) => (
            <div
              key={course.id}
              className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center"
            >
              <div className="h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                {course.thumbnail ? (
                  <img src={course.thumbnail} alt={course.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-500 to-brand-700 text-xl font-bold text-white">
                    {course.title.charAt(0)}
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/courses/${course.slug}`}
                    className="truncate text-sm font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                  >
                    {course.title}
                  </Link>
                  <Badge variant={statusVariant(course.status)}>{course.status}</Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {course.enrollmentCount} enrollments · {course.totalLessons} lessons ·{' '}
                  {formatPrice(course.price, course.isFree)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {course.status !== 'published' && (
                  <Button size="sm" variant="secondary" onClick={() => handlePublish(course.id)}>
                    Publish
                  </Button>
                )}
                <Link to={`/instructor/courses/${course.id}`}>
                  <Button size="sm" variant="secondary">
                    Edit
                  </Button>
                </Link>
                <Button size="sm" variant="danger" onClick={() => handleDelete(course.id)}>
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

