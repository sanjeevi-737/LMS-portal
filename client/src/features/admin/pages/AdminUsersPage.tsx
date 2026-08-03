import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAdminUsers, useUpdateAdminUser } from '@/features/admin/hooks';
import { downloadAdminCSV } from '@/api/admin';
import { useAuth } from '@/hooks/useAuth';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { formatDate } from '@/utils/format';
import type { Role } from '@/types';
import type { AdminUser } from '@/types/admin';

const ROLES: Role[] = ['student', 'instructor', 'admin'];

export const AdminUsersPage = () => {
  const { user: me } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const role = (searchParams.get('role') ?? '') as Role | '';
  const isActive = searchParams.get('isActive') ?? '';
  const isInstructorApproved = searchParams.get('isInstructorApproved') ?? '';
  const page = Number(searchParams.get('page') ?? '1');

  const [qInput, setQInput] = useState(q);
  const [exporting, setExporting] = useState(false);

  const { data, isLoading } = useAdminUsers({ q, role, isActive, isInstructorApproved, page, limit: 20 });
  const updateUserMutation = useUpdateAdminUser();

  const updateParams = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    next.delete('page');
    setSearchParams(next);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await downloadAdminCSV('users');
      toast.success('Users exported');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not export users');
    } finally {
      setExporting(false);
    }
  };

  const goToPage = (target: number) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(target));
    setSearchParams(next);
  };

  const handleUpdate = async (user: AdminUser, payload: Parameters<typeof updateUserMutation.mutateAsync>[0]['payload']) => {
    try {
      await updateUserMutation.mutateAsync({ userId: user.id, payload });
      toast.success('User updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update user');
    }
  };

  const users = data?.users ?? [];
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
            placeholder="Search by name or email…"
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm transition-colors focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <Select
          value={role}
          onChange={(e) => updateParams({ role: e.target.value })}
          className="sm:w-40"
          aria-label="Filter by role"
        >
          <option value="">All roles</option>
          <option value="student">Student</option>
          <option value="instructor">Instructor</option>
          <option value="admin">Admin</option>
        </Select>
        <Select
          value={isActive}
          onChange={(e) => updateParams({ isActive: e.target.value })}
          className="sm:w-40"
          aria-label="Filter by account status"
        >
          <option value="">All accounts</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </Select>
        <Select
          value={isInstructorApproved}
          onChange={(e) => updateParams({ isInstructorApproved: e.target.value })}
          className="sm:w-40"
          aria-label="Filter by instructor approval"
        >
          <option value="">All instructors</option>
          <option value="false">Pending review</option>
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
                  <th className="px-6 py-3 font-medium">User</th>
                  <th className="px-6 py-3 font-medium">Role</th>
                  <th className="px-6 py-3 font-medium">Verification</th>
                  <th className="px-6 py-3 font-medium">Instructor</th>
                  <th className="px-6 py-3 font-medium">Account</th>
                  <th className="px-6 py-3 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((user) => {
                  const isSelf = user.id === me?.id;
                  return (
                    <tr key={user.id}>
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-medium text-white">
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900 dark:text-white">
                              {user.name}
                              {isSelf && <span className="ml-1 text-xs text-slate-400">(you)</span>}
                            </p>
                            <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-3">
                        <Select
                          value={user.role}
                          disabled={isSelf}
                          onChange={(e) => handleUpdate(user, { role: e.target.value as Role })}
                          className="w-36"
                          aria-label={`Role for ${user.name}`}
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </Select>
                      </td>
                      <td className="px-6 py-3">
                        <Badge variant={user.isVerified ? 'green' : 'amber'}>
                          {user.isVerified ? 'Verified' : 'Unverified'}
                        </Badge>
                      </td>
                      <td className="px-6 py-3">
                        {user.role === 'instructor' ? (
                          user.isInstructorApproved ? (
                            <div className="flex items-center gap-2">
                              <Badge variant="green">Approved</Badge>
                              {!isSelf && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleUpdate(user, { isInstructorApproved: false })}
                                >
                                  Revoke
                                </Button>
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <Badge variant="amber">Pending</Badge>
                              {!isSelf && (
                                <Button
                                  size="sm"
                                  onClick={() => handleUpdate(user, { isInstructorApproved: true })}
                                >
                                  Approve
                                </Button>
                              )}
                            </div>
                          )
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-2">
                          <Badge variant={user.isActive ? 'green' : 'red'}>
                            {user.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                          {!isSelf && (
                            <Button
                              size="sm"
                              variant={user.isActive ? 'danger' : 'secondary'}
                              onClick={() => handleUpdate(user, { isActive: !user.isActive })}
                              loading={updateUserMutation.isPending}
                            >
                              {user.isActive ? 'Deactivate' : 'Activate'}
                            </Button>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-3 text-slate-600 dark:text-slate-300">{formatDate(user.createdAt)}</td>
                    </tr>
                  );
                })}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-slate-500 dark:text-slate-400">
                      No users match these filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Page {pagination.page} of {pagination.pages} · {pagination.total} users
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
    </div>
  );
};
