import { useQuery } from '@tanstack/react-query';
import * as dashboardApi from '@/api/dashboard';

export const useStudentDashboard = () =>
  useQuery({
    queryKey: ['student-dashboard'],
    queryFn: dashboardApi.fetchStudentDashboard,
  });

export const useInstructorDashboard = () =>
  useQuery({
    queryKey: ['instructor-dashboard'],
    queryFn: dashboardApi.fetchInstructorDashboard,
  });
