import { useMemo } from 'react';
import { useAppSelector } from './redux';

export const useAuth = () => {
  const user = useAppSelector((state) => state.auth.user);
  const status = useAppSelector((state) => state.auth.status);

  return useMemo(
    () => ({
      user,
      status,
      isAuthenticated: Boolean(user),
      isLoading: status === 'loading',
    }),
    [user, status]
  );
};
