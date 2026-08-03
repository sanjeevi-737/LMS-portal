import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as paymentsApi from '@/api/payments';

export const useCheckout = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, couponCode }: { courseId: string; couponCode?: string }) =>
      paymentsApi.checkoutCourse(courseId, couponCode),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
      queryClient.invalidateQueries({ queryKey: ['order-for-course'] });
    },
  });
};

export const useMyOrders = () =>
  useQuery({
    queryKey: ['my-orders'],
    queryFn: paymentsApi.fetchMyOrders,
  });

export const useOrderForCourse = (
  courseId: string,
  options: { enabled?: boolean; refetchInterval?: number | false } = {}
) =>
  useQuery({
    queryKey: ['order-for-course', courseId],
    queryFn: () => paymentsApi.fetchOrderForCourse(courseId),
    enabled: Boolean(courseId) && (options.enabled ?? true),
    retry: false,
    refetchInterval: options.refetchInterval,
  });


