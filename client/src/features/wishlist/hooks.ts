import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as wishlistApi from '@/api/wishlist';

export const useWishlist = (enabled = true) =>
  useQuery({
    queryKey: ['wishlist'],
    queryFn: wishlistApi.fetchWishlist,
    enabled,
  });

export const useWishlistToggle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, remove }: { courseId: string; remove: boolean }) =>
      remove ? wishlistApi.removeFromWishlist(courseId) : wishlistApi.addToWishlist(courseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
  });
};
