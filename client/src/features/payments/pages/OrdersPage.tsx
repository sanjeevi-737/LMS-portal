import { Link } from 'react-router-dom';
import { useMyOrders } from '@/features/payments/hooks';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { formatDate, formatPrice } from '@/utils/format';
import type { OrderStatus } from '@/types/course';

const STATUS_STYLES: Record<OrderStatus, string> = {
  pending: 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  paid: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  failed: 'bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400',
  refunded: 'bg-slate-100 text-slate-600 dark:bg-slate-500/10 dark:text-slate-400',
};

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending',
  paid: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded',
};

export const OrdersPage = () => {
  const { data: orders, isLoading } = useMyOrders();

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">Orders</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        Your payment history for purchased courses.
      </p>

      {!orders || orders.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No orders yet</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Paid courses you purchase will show up here.
          </p>
          <Link to="/courses" className="mt-6 inline-block">
            <Button>Explore courses</Button>
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center"
            >
              <Link
                to={order.course ? `/courses/${order.course.slug}` : '/courses'}
                className="h-20 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800 sm:w-32"
              >
                {order.course?.thumbnail ? (
                  <img src={order.course.thumbnail} alt={order.course.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-500 to-brand-700">
                    <span className="text-xl font-bold text-white">
                      {order.course?.title.charAt(0).toUpperCase() ?? 'C'}
                    </span>
                  </div>
                )}
              </Link>
              <div className="min-w-0 flex-1">
                <Link
                  to={order.course ? `/courses/${order.course.slug}` : '/courses'}
                  className="line-clamp-1 text-sm font-semibold text-slate-900 transition-colors hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                >
                  {order.course?.title ?? 'Course'}
                </Link>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Purchased {formatDate(order.createdAt)} · {order.provider}
                </p>
                {order.couponCode && (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-medium dark:bg-emerald-500/10">
                      Coupon {order.couponCode} applied
                    </span>
                    {order.discountAmount > 0 && <span>saved ${order.discountAmount.toFixed(2)}</span>}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${STATUS_STYLES[order.status]}`}
                >
                  {STATUS_LABELS[order.status]}
                </span>
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {formatPrice(order.amount, false)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

