import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  useInstructorCourse,
  useUpdateCourse,
  usePublishCourse,
  useAddModule,
  useUpdateModule,
  useDeleteModule,
  useAddLesson,
  useUpdateLesson,
  useDeleteLesson,
} from '@/features/instructor/hooks';
import { useCategories } from '@/features/catalog/hooks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Spinner } from '@/components/ui/Spinner';
import { getErrorDetails } from '@/api/errors';
import { formatDuration } from '@/utils/format';
import type { CourseDetail, CourseFormData, CourseLesson, CourseModule, LessonFormData, LessonType } from '@/types/course';

const LESSON_TYPES: LessonType[] = ['video', 'text', 'pdf', 'quiz', 'assignment'];

const LEVELS: { value: string; label: string }[] = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

interface PublishError {
  field: string;
  message: string;
}

const emptyLessonForm = {
  moduleId: '',
  lessonId: null as string | null,
  title: '',
  type: 'video' as LessonType,
  duration: '10',
  videoUrl: '',
  content: '',
  resourceUrl: '',
  isPreview: false,
};

const toForm = (course: Partial<CourseDetail>) => ({
  title: course.title ?? '',
  category: course.category?.id ?? '',
  subcategory: course.subcategory ?? '',
  shortDescription: course.shortDescription ?? '',
  description: course.description ?? '',
  level: course.level ?? 'beginner',
  language: course.language ?? 'English',
  price: String(course.price ?? 0),
  isFree: course.isFree ?? false,
  thumbnail: course.thumbnail ?? '',
  promoVideoUrl: course.promoVideoUrl ?? '',
  tags: (course.tags ?? []).join(', '),
  requirements: (course.requirements ?? []).join('\n'),
  outcomes: (course.outcomes ?? []).join('\n'),
});

export const InstructorCourseEditorPage = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { data: course, isLoading } = useInstructorCourse(courseId ?? '');
  const { data: categories } = useCategories();
  const updateCourse = useUpdateCourse();
  const publishCourse = usePublishCourse();
  const addModule = useAddModule();
  const updateModule = useUpdateModule();
  const deleteModule = useDeleteModule();
  const addLesson = useAddLesson();
  const updateLesson = useUpdateLesson();
  const deleteLesson = useDeleteLesson();

  const [form, setForm] = useState(() => toForm({}));
  const [hydrated, setHydrated] = useState(false);
  const [publishErrors, setPublishErrors] = useState<PublishError[]>([]);
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [editingModule, setEditingModule] = useState<{ id: string; title: string } | null>(null);
  const [lessonForm, setLessonForm] = useState(emptyLessonForm);

  useEffect(() => {
    if (course && !hydrated) {
      setForm(toForm(course));
      setHydrated(true);
    }
  }, [course, hydrated]);

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white py-20 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Course not found</p>
        <Button variant="secondary" className="mt-4" onClick={() => navigate('/instructor/courses')}>
          Back to courses
        </Button>
      </div>
    );
  }

  const setField = (field: string, value: unknown) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSaveDetails = async () => {
    try {
      await updateCourse.mutateAsync({
        courseId: course.id,
        payload: {
          title: form.title,
          category: form.category,
          subcategory: form.subcategory,
          shortDescription: form.shortDescription,
          description: form.description,
          level: form.level as CourseFormData['level'],
          language: form.language,
          price: Number(form.price) || 0,
          isFree: form.isFree,
          thumbnail: form.thumbnail,
          promoVideoUrl: form.promoVideoUrl,
          tags: form.tags
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean),
          requirements: form.requirements
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
          outcomes: form.outcomes
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
        },
      });
      toast.success('Course details saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save course');
    }
  };

  const handlePublish = async () => {
    setPublishErrors([]);
    try {
      await publishCourse.mutateAsync(course.id);
      toast.success('Course published!');
    } catch (err) {
      const details = getErrorDetails(err);
      setPublishErrors(details.errors.length > 0 ? details.errors : [{ field: 'course', message: details.message }]);
    }
  };

  const handleAddModule = async () => {
    if (!newModuleTitle.trim()) return;
    try {
      await addModule.mutateAsync({ courseId: course.id, title: newModuleTitle.trim() });
      setNewModuleTitle('');
      toast.success('Module added');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not add module');
    }
  };

  const handleSaveModule = async () => {
    if (!editingModule) return;
    try {
      await updateModule.mutateAsync({ courseId: course.id, moduleId: editingModule.id, title: editingModule.title.trim() });
      setEditingModule(null);
      toast.success('Module updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update module');
    }
  };

  const handleDeleteModule = async (moduleId: string) => {
    if (!window.confirm('Delete this module and its lessons?')) return;
    try {
      await deleteModule.mutateAsync({ courseId: course.id, moduleId });
      toast.success('Module deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete module');
    }
  };

  const openLessonForm = (module: CourseModule, lesson?: CourseLesson) => {
    setLessonForm(
      lesson
        ? {
            moduleId: module.id,
            lessonId: lesson.id,
            title: lesson.title,
            type: lesson.type,
            duration: String(lesson.duration || 0),
            videoUrl: lesson.videoUrl ?? '',
            content: lesson.content ?? '',
            resourceUrl: lesson.resourceUrl ?? '',
            isPreview: lesson.isPreview,
          }
        : { ...emptyLessonForm, moduleId: module.id }
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveLesson = async () => {
    const payload: LessonFormData = {
      title: lessonForm.title,
      type: lessonForm.type,
      duration: Number(lessonForm.duration) || 0,
      videoUrl: lessonForm.videoUrl,
      content: lessonForm.content,
      resourceUrl: lessonForm.resourceUrl,
      isPreview: lessonForm.isPreview,
    };
    if (!payload.title.trim()) {
      toast.error('Lesson title is required');
      return;
    }
    try {
      if (lessonForm.lessonId) {
        await updateLesson.mutateAsync({
          courseId: course.id,
          moduleId: lessonForm.moduleId,
          lessonId: lessonForm.lessonId,
          payload,
        });
        toast.success('Lesson updated');
      } else {
        await addLesson.mutateAsync({
          courseId: course.id,
          moduleId: lessonForm.moduleId,
          payload,
        });
        toast.success('Lesson added');
      }
      setLessonForm(emptyLessonForm);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save lesson');
    }
  };

  const handleDeleteLesson = async (moduleId: string, lessonId: string) => {
    if (!window.confirm('Delete this lesson?')) return;
    try {
      await deleteLesson.mutateAsync({ courseId: course.id, moduleId, lessonId });
      toast.success('Lesson deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete lesson');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{course.title}</h2>
          <div className="mt-1 flex items-center gap-2">
            <Badge variant={course.status === 'published' ? 'green' : 'amber'}>{course.status}</Badge>
            {course.isApproved && <Badge variant="brand">Approved</Badge>}
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => navigate('/instructor/courses')}>
            Back
          </Button>
          <Button onClick={handlePublish} loading={publishCourse.isPending}>
            Publish course
          </Button>
        </div>
      </div>

      {publishErrors.length > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-500/30 dark:bg-red-500/10">
          <p className="text-sm font-semibold text-red-700 dark:text-red-300">
            Course is not ready to publish
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-red-600 dark:text-red-400">
            {publishErrors.map((error, index) => (
              <li key={index}>{error.message}</li>
            ))}
          </ul>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Course details</h3>
          <Button size="sm" onClick={handleSaveDetails} loading={updateCourse.isPending}>
            Save details
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Title" value={form.title} onChange={(e) => setField('title', e.target.value)} />
          <Select label="Category" value={form.category} onChange={(e) => setField('category', e.target.value)}>
            <option value="">Select a category</option>
            {categories?.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
          <Input
            label="Subcategory"
            value={form.subcategory}
            onChange={(e) => setField('subcategory', e.target.value)}
          />
          <Select label="Level" value={form.level} onChange={(e) => setField('level', e.target.value)}>
            {LEVELS.map((level) => (
              <option key={level.value} value={level.value}>
                {level.label}
              </option>
            ))}
          </Select>
          <Input label="Language" value={form.language} onChange={(e) => setField('language', e.target.value)} />
          <div className="flex items-end gap-4">
            <Input
              label="Price (USD)"
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              disabled={form.isFree}
              onChange={(e) => setField('price', e.target.value)}
            />
            <label className="mb-2.5 flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={form.isFree}
                onChange={(e) => setField('isFree', e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500 dark:border-slate-600 dark:bg-slate-800"
              />
              Free
            </label>
          </div>
          <Input label="Thumbnail URL" value={form.thumbnail} onChange={(e) => setField('thumbnail', e.target.value)} />
          <Input
            label="Promo video URL"
            value={form.promoVideoUrl}
            onChange={(e) => setField('promoVideoUrl', e.target.value)}
          />
        </div>
        <div className="mt-4 space-y-4">
          <Input
            label="Short description"
            value={form.shortDescription}
            onChange={(e) => setField('shortDescription', e.target.value)}
            hint="Shown on course cards (max 300 characters)"
          />
          <Textarea
            label="Full description"
            rows={5}
            value={form.description}
            onChange={(e) => setField('description', e.target.value)}
          />
          <Input
            label="Tags"
            value={form.tags}
            onChange={(e) => setField('tags', e.target.value)}
            hint="Comma separated"
          />
          <Textarea
            label="Requirements"
            rows={3}
            value={form.requirements}
            onChange={(e) => setField('requirements', e.target.value)}
            hint="One per line"
          />
          <Textarea
            label="What you will learn"
            rows={3}
            value={form.outcomes}
            onChange={(e) => setField('outcomes', e.target.value)}
            hint="One per line"
          />
        </div>
      </section>

      {lessonForm.moduleId && (
        <section className="rounded-2xl border border-brand-200 bg-brand-50/50 p-6 dark:border-brand-500/30 dark:bg-brand-500/5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              {lessonForm.lessonId ? 'Edit lesson' : 'Add lesson'}
            </h3>
            <Button variant="ghost" size="sm" onClick={() => setLessonForm(emptyLessonForm)}>
              Cancel
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Lesson title"
              value={lessonForm.title}
              onChange={(e) => setLessonForm((current) => ({ ...current, title: e.target.value }))}
            />
            <Select
              label="Type"
              value={lessonForm.type}
              onChange={(e) => setLessonForm((current) => ({ ...current, type: e.target.value as LessonType }))}
            >
              {LESSON_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </option>
              ))}
            </Select>
            <Input
              label="Duration (minutes)"
              type="number"
              min="0"
              value={lessonForm.duration}
              onChange={(e) => setLessonForm((current) => ({ ...current, duration: e.target.value }))}
            />
            <Input
              label="Video URL"
              value={lessonForm.videoUrl}
              onChange={(e) => setLessonForm((current) => ({ ...current, videoUrl: e.target.value }))}
            />
            <Textarea
              label="Text content"
              rows={3}
              value={lessonForm.content}
              onChange={(e) => setLessonForm((current) => ({ ...current, content: e.target.value }))}
            />
            <Input
              label="Resource URL"
              value={lessonForm.resourceUrl}
              onChange={(e) => setLessonForm((current) => ({ ...current, resourceUrl: e.target.value }))}
            />
          </div>
          <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={lessonForm.isPreview}
              onChange={(e) => setLessonForm((current) => ({ ...current, isPreview: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500 dark:border-slate-600 dark:bg-slate-800"
            />
            Preview lesson (visible to non-enrolled students)
          </label>
          <Button className="mt-4" onClick={handleSaveLesson} loading={addLesson.isPending || updateLesson.isPending}>
            {lessonForm.lessonId ? 'Save lesson' : 'Add lesson'}
          </Button>
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Modules & lessons</h3>
        <div className="mt-4 flex gap-3">
          <Input
            value={newModuleTitle}
            onChange={(e) => setNewModuleTitle(e.target.value)}
            placeholder="New module title"
          />
          <Button onClick={handleAddModule} loading={addModule.isPending} className="shrink-0">
            Add module
          </Button>
        </div>

        <div className="mt-6 space-y-4">
          {course.modules.map((module) => (
            <div key={module.id} className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3 dark:bg-slate-800">
                {editingModule?.id === module.id ? (
                  <div className="flex flex-1 gap-2">
                    <Input
                      value={editingModule.title}
                      onChange={(e) => setEditingModule((current) => current ? { ...current, title: e.target.value } : current)}
                    />
                    <Button size="sm" onClick={handleSaveModule}>
                      Save
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingModule(null)}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{module.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{module.lessons.length} lessons</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="ghost" onClick={() => setEditingModule({ id: module.id, title: module.title })}>
                        Rename
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => openLessonForm(module)}>
                        Add lesson
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => handleDeleteModule(module.id)}>
                        Delete
                      </Button>
                    </div>
                  </>
                )}
              </div>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {module.lessons.map((lesson) => (
                  <li key={lesson.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm text-slate-800 dark:text-slate-200">{lesson.title}</p>
                      <p className="text-xs text-slate-400">
                        {lesson.type} · {formatDuration(lesson.duration)}
                        {lesson.isPreview && ' · Preview'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="ghost" onClick={() => openLessonForm(module, lesson)}>
                        Edit
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => handleDeleteLesson(module.id, lesson.id)}>
                        Delete
                      </Button>
                    </div>
                  </li>
                ))}
                {module.lessons.length === 0 && (
                  <li className="px-4 py-3 text-sm text-slate-400">No lessons yet.</li>
                )}
              </ul>
            </div>
          ))}
          {course.modules.length === 0 && (
            <p className="py-6 text-center text-sm text-slate-400">Add your first module to get started.</p>
          )}
        </div>
      </section>
    </div>
  );
};

