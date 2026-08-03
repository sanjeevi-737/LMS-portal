import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as enrollmentsApi from '@/api/enrollments';

export const useMyEnrollments = () =>
  useQuery({
    queryKey: ['my-enrollments'],
    queryFn: enrollmentsApi.fetchMyEnrollments,
  });

export const useEnroll = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (courseId: string) => enrollmentsApi.enrollInCourse(courseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['student-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['course'] });
    },
  });
};

export const useUpdateProgress = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, lessonId }: { courseId: string; lessonId: string }) =>
      enrollmentsApi.updateLessonProgress(courseId, lessonId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['learn-course'] });
      queryClient.invalidateQueries({ queryKey: ['my-enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['student-dashboard'] });
    },
  });
};
