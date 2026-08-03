import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAdminCourses, useSetCourseApproval, useSetCourseFeatured } from '@/features/admin/hooks';
import { downloadAdminCSV } from '@/api/admin';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/Textarea';
import { formatDate, formatPrice } from '@/utils/format';
import type { AdminCourse } from '@/types/admin';

export const AdminCoursesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const status = (searchParams.get('status') ?? '') as 'draft' | 'published' | 'archived' | '';
  const isApproved = searchParams.get('isApproved') ?? '';
  const page = Number(searchParams.get('page') ?? '1');

  const [qInput, setQInput] = useState(q);
  const [rejectTarget, setRejectTarget] = useState<AdminCourse | null>(null);
  const [note, setNote] = useState('');
  const [exporting, setExporting] = useState(false);

  const { data, isLoading } = useAdminCourses({ q, status, isApproved, page, limit: 20 });
  const approvalMutation = useSetCourseApproval();
  const featuredMutation = useSetCourseFeatured();

  const updateParams = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    next.delete('page');
    setSearchParams(next);
  };

  const goToPage = (target: number) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(target));
    setSearchParams(next);
  };

  const handleApprove = async (course: AdminCourse) => {
    try {
      await approvalMutation.mutateAsync({ courseId: course.id, approved: true });
      toast.success('Course approved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not approve course');
    }
  };

  const openReject = (course: AdminCourse) => {
    setRejectTarget(course);
    setNote(course.adminNote ?? '');
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    try {
      await approvalMutation.mutateAsync({ courseId: rejectTarget.id, approved: false, note });
      toast.success('Course rejected');
      setRejectTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not reject course');
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await downloadAdminCSV('courses');
      toast.success('Courses exported');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not export courses');
    } finally {
      setExporting(false);
    }
  };

  const handleFeature = async (course: AdminCourse) => {
    try {
      await featuredMutation.mutateAsync({ courseId: course.id, featured: !course.isFeatured });
      toast.success(course.isFeatured ? 'Removed from featured' : 'Featured course');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update featured status');
    }
  };

  const courses = data?.courses ?? [];
  const pagination = data?.pagination;

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <input
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') updateParams({ q: qInput.trim() });
            }}
            placeholder="Search courses…"
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm transition-colors focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <Select
          value={status}
          onChange={(e) => updateParams({ status: e.target.value })}
          className="sm:w-44"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </Select>
        <Select
          value={isApproved}
          onChange={(e) => updateParams({ isApproved: e.target.value })}
          className="sm:w-44"
          aria-label="Filter by approval"
        >
          <option value="">All approvals</option>
          <option value="false">Pending / rejected</option>
          <option value="true">Approved</option>
        </Select>
        <Button variant="secondary" size="md" onClick={() => updateParams({ q: qInput.trim() })}>
          Search
        </Button>
        <Button variant="secondary" size="md" onClick={handleExport} loading={exporting}>
          Export CSV
        </Button>
      </div>

      {isLoading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <Spinner className="h-8 w-8 text-brand-600" />
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="px-6 py-3 font-medium">Course</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium">Approval</th>
                  <th className="px-6 py-3 font-medium">Featured</th>
                  <th className="px-6 py-3 font-medium">Price</th>
                  <th className="px-6 py-3 font-medium">Updated</th>
                  <th className="px-6 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {courses.map((course) => (
                  <tr key={course.id}>
                    <td className="max-w-xs px-6 py-3">
                      <p className="truncate font-medium text-slate-900 dark:text-white">{course.title}</p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {course.instructor?.name ?? 'Unknown instructor'}
                      </p>
                      {course.adminNote && (
                        <p className="mt-1 truncate text-xs text-amber-600 dark:text-amber-400">
                          Note: {course.adminNote}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-3">
                      <Badge variant={course.status === 'published' ? 'green' : course.status === 'draft' ? 'slate' : 'amber'}>
                        {course.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-3">
                      <Badge variant={course.isApproved ? 'green' : 'red'}>
                        {course.isApproved ? 'Approved' : 'Not approved'}
                      </Badge>
                    </td>
                    <td className="px-6 py-3">
                      <Badge variant={course.isFeatured ? 'brand' : 'slate'}>
                        {course.isFeatured ? 'Featured' : '—'}
                      </Badge>
                    </td>
                    <td className="px-6 py-3 text-slate-600 dark:text-slate-300">
                      {formatPrice(course.price, course.isFree)}
                    </td>
                    <td className="px-6 py-3 text-slate-600 dark:text-slate-300">{formatDate(course.updatedAt)}</td>
                    <td className="px-6 py-3">
                      <div className="flex flex-wrap gap-2">
                        {!course.isApproved ? (
                          <Button
                            size="sm"
                            onClick={() => handleApprove(course)}
                            loading={approvalMutation.isPending}
                          >
                            Approve
                          </Button>
                        ) : (
                          <Button size="sm" variant="danger" onClick={() => openReject(course)}>
                            Reject
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleFeature(course)}
                          disabled={course.status !== 'published' || !course.isApproved}
                        >
                          {course.isFeatured ? 'Unfeature' : 'Feature'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {courses.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-slate-500 dark:text-slate-400">
                      No courses match these filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Page {pagination.page} of {pagination.pages} · {pagination.total} courses
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={pagination.page <= 1}
                  onClick={() => goToPage(pagination.page - 1)}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => goToPage(pagination.page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Reject “{rejectTarget.title}”
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              The course stays visible to its owner. Add a note so the instructor knows why.
            </p>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Reason for rejection (optional)…"
              rows={3}
              className="mt-4"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setRejectTarget(null)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={handleReject} loading={approvalMutation.isPending}>
                Reject course
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
