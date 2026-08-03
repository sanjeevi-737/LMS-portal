import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  useAdminCoupons,
  useCreateCoupon,
  useDeleteCoupon,
  useUpdateCoupon,
} from '@/features/admin/hooks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/Textarea';
import { formatDate } from '@/utils/format';
import type { Coupon, CouponFormValues, DiscountType } from '@/types/admin';

const emptyForm: CouponFormValues = {
  code: '',
  description: '',
  discountType: 'percent',
  discountValue: 10,
  isActive: true,
  validFrom: '',
  validUntil: '',
  maxUses: '',
};

const toDateInput = (value: string | null): string => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const couponToForm = (coupon: Coupon): CouponFormValues => ({
  code: coupon.code,
  description: coupon.description,
  discountType: coupon.discountType,
  discountValue: coupon.discountValue,
  isActive: coupon.isActive,
  validFrom: toDateInput(coupon.validFrom),
  validUntil: toDateInput(coupon.validUntil),
  maxUses: coupon.maxUses === null ? '' : String(coupon.maxUses),
});

export const AdminCouponsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const status = searchParams.get('status') ?? '';
  const page = Number(searchParams.get('page') ?? '1');

  const [qInput, setQInput] = useState(q);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [form, setForm] = useState<CouponFormValues>(emptyForm);
  const [formError, setFormError] = useState('');

  const { data, isLoading } = useAdminCoupons({ q, status, page, limit: 20 });
  const createMutation = useCreateCoupon();
  const updateMutation = useUpdateCoupon();
  const deleteMutation = useDeleteCoupon();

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

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (coupon: Coupon) => {
    setEditing(coupon);
    setForm(couponToForm(coupon));
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = async () => {
    if (form.code.trim().length < 2) {
      setFormError('Coupon code must be at least 2 characters');
      return;
    }
    if (!(form.discountValue > 0)) {
      setFormError('Discount value must be greater than 0');
      return;
    }
    if (form.discountType === 'percent' && form.discountValue > 100) {
      setFormError('Percent discount cannot exceed 100');
      return;
    }
    try {
      if (editing) {
        await updateMutation.mutateAsync({ couponId: editing.id, payload: form });
        toast.success('Coupon updated');
      } else {
        await createMutation.mutateAsync(form);
        toast.success('Coupon created');
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save coupon');
    }
  };

  const handleDelete = async (coupon: Coupon) => {
    if (!window.confirm(`Delete coupon ${coupon.code}? This cannot be undone.`)) return;
    try {
      await deleteMutation.mutateAsync(coupon.id);
      toast.success('Coupon deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete coupon');
    }
  };

  const setField = <K extends keyof CouponFormValues>(key: K, value: CouponFormValues[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const coupons = data?.coupons ?? [];
  const pagination = data?.pagination;

  const usageLabel = (coupon: Coupon) =>
    coupon.maxUses === null ? `${coupon.usedCount} uses` : `${coupon.usedCount} / ${coupon.maxUses}`;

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
            placeholder="Search coupon codes…"
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm transition-colors focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <Select
          value={status}
          onChange={(e) => updateParams({ status: e.target.value })}
          className="sm:w-44"
          aria-label="Filter by coupon status"
        >
          <option value="">All statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </Select>
        <Button variant="secondary" size="md" onClick={() => updateParams({ q: qInput.trim() })}>
          Search
        </Button>
        <Button size="md" onClick={openCreate}>
          New coupon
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
                  <th className="px-6 py-3 font-medium">Code</th>
                  <th className="px-6 py-3 font-medium">Discount</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium">Usage</th>
                  <th className="px-6 py-3 font-medium">Valid until</th>
                  <th className="px-6 py-3 font-medium">Updated</th>
                  <th className="px-6 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {coupons.map((coupon) => (
                  <tr key={coupon.id}>
                    <td className="px-6 py-3">
                      <p className="font-mono font-semibold text-slate-900 dark:text-white">{coupon.code}</p>
                      {coupon.description && (
                        <p className="mt-0.5 max-w-[240px] truncate text-xs text-slate-500 dark:text-slate-400">
                          {coupon.description}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-3 text-slate-600 dark:text-slate-300">
                      {coupon.discountType === 'percent'
                        ? `${coupon.discountValue}% off`
                        : `$${coupon.discountValue} off`}
                    </td>
                    <td className="px-6 py-3">
                      <Badge variant={coupon.isActive ? 'green' : 'slate'}>
                        {coupon.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-6 py-3 text-slate-600 dark:text-slate-300">{usageLabel(coupon)}</td>
                    <td className="px-6 py-3 text-slate-600 dark:text-slate-300">
                      {coupon.validUntil ? formatDate(coupon.validUntil) : 'No expiry'}
                    </td>
                    <td className="px-6 py-3 text-slate-600 dark:text-slate-300">{formatDate(coupon.updatedAt)}</td>
                    <td className="px-6 py-3">
                      <div className="flex gap-2">
                        <Button size="sm" variant="secondary" onClick={() => openEdit(coupon)}>
                          Edit
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => handleDelete(coupon)}>
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {coupons.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-slate-500 dark:text-slate-400">
                      No coupons found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Page {pagination.page} of {pagination.pages} · {pagination.total} coupons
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

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {editing ? `Edit coupon ${editing.code}` : 'New coupon'}
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Input
                label="Code"
                value={form.code}
                onChange={(e) => setField('code', e.target.value.toUpperCase())}
                placeholder="SUMMER20"
              />
              <Select
                label="Discount type"
                value={form.discountType}
                onChange={(e) => setField('discountType', e.target.value as DiscountType)}
              >
                <option value="percent">Percent</option>
                <option value="fixed">Fixed amount</option>
              </Select>
              <Input
                label={form.discountType === 'percent' ? 'Discount (%)' : 'Discount ($)'}
                type="number"
                min="0"
                step="any"
                value={form.discountValue}
                onChange={(e) => setField('discountValue', Number(e.target.value))}
              />
              <Input
                label="Max uses (optional)"
                type="number"
                min="1"
                value={form.maxUses}
                onChange={(e) => setField('maxUses', e.target.value)}
                hint="Leave empty for unlimited"
              />
              <Input
                label="Valid from (optional)"
                type="date"
                value={form.validFrom}
                onChange={(e) => setField('validFrom', e.target.value)}
              />
              <Input
                label="Valid until (optional)"
                type="date"
                value={form.validUntil}
                onChange={(e) => setField('validUntil', e.target.value)}
              />
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setField('isActive', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                Active
              </label>
              <div className="sm:col-span-2">
                <Textarea
                  label="Description (optional)"
                  value={form.description}
                  onChange={(e) => setField('description', e.target.value)}
                  placeholder="e.g. Launch week discount"
                  rows={2}
                />
              </div>
            </div>
            {formError && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{formError}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                loading={createMutation.isPending || updateMutation.isPending}
              >
                {editing ? 'Save changes' : 'Create coupon'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
