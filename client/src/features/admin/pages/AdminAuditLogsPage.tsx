import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuditLogs } from '@/features/admin/hooks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { formatDate } from '@/utils/format';

const ACTION_LABELS: Record<string, string> = {
  'course.approved': 'Course approved',
  'course.rejected': 'Course rejected',
  'course.featured': 'Course featured',
  'course.unfeatured': 'Course unfeatured',
  'user.updated': 'User updated',
  'coupon.created': 'Coupon created',
  'coupon.updated': 'Coupon updated',
  'coupon.deleted': 'Coupon deleted',
};

const TARGET_TYPES = ['Course', 'User', 'Coupon'] as const;

const formatAction = (action: string) => ACTION_LABELS[action] ?? action;

export const AdminAuditLogsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const action = searchParams.get('action') ?? '';
  const targetType = searchParams.get('targetType') ?? '';
  const page = Number(searchParams.get('page') ?? '1');

  const [actionInput, setActionInput] = useState(action);

  const { data, isLoading } = useAuditLogs({ action, targetType, page, limit: 20 });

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

  const logs = data?.logs ?? [];
  const pagination = data?.pagination;

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <input
            value={actionInput}
            onChange={(e) => setActionInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') updateParams({ action: actionInput.trim() });
            }}
            placeholder="Filter by action (e.g. course.approved)…"
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm transition-colors focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <Select
          value={targetType}
          onChange={(e) => updateParams({ targetType: e.target.value })}
          className="sm:w-44"
          aria-label="Filter by target type"
        >
          <option value="">All targets</option>
          {TARGET_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </Select>
        <Button variant="secondary" size="md" onClick={() => updateParams({ action: actionInput.trim() })}>
          Search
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
                  <th className="px-6 py-3 font-medium">When</th>
                  <th className="px-6 py-3 font-medium">Admin</th>
                  <th className="px-6 py-3 font-medium">Action</th>
                  <th className="px-6 py-3 font-medium">Target</th>
                  <th className="px-6 py-3 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap px-6 py-3 text-slate-600 dark:text-slate-300">
                      {formatDate(log.createdAt)}
                    </td>
                    <td className="px-6 py-3">
                      <p className="font-medium text-slate-900 dark:text-white">{log.admin?.name ?? 'Unknown admin'}</p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">{log.admin?.email}</p>
                    </td>
                    <td className="px-6 py-3">
                      <Badge variant="brand">{formatAction(log.action)}</Badge>
                    </td>
                    <td className="px-6 py-3">
                      <p className="text-slate-600 dark:text-slate-300">{log.targetType}</p>
                      <p className="font-mono text-xs text-slate-400">{log.targetId}</p>
                    </td>
                    <td className="max-w-xs px-6 py-3">
                      {log.details ? (
                        <pre className="truncate whitespace-pre-wrap font-mono text-xs text-slate-500 dark:text-slate-400">
                          {JSON.stringify(log.details)}
                        </pre>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-slate-500 dark:text-slate-400">
                      No audit activity found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Page {pagination.page} of {pagination.pages} · {pagination.total} entries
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
