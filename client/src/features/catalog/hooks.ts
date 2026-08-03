import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import * as catalogApi from '@/api/catalog';
import type { CourseQuery } from '@/types/course';

export const useCategories = () =>
  useQuery({
    queryKey: ['categories'],
    queryFn: catalogApi.fetchCategories,
  });

export const useCourses = (params: CourseQuery) =>
  useQuery({
    queryKey: ['courses', params],
    queryFn: () => catalogApi.fetchCourses(params),
    placeholderData: keepPreviousData,
  });

export const useCourse = (slug: string) =>
  useQuery({
    queryKey: ['course', slug],
    queryFn: () => catalogApi.fetchCourseBySlug(slug),
    enabled: Boolean(slug),
  });

export const useLearnCourse = (slug: string) =>
  useQuery({
    queryKey: ['learn-course', slug],
    queryFn: () => catalogApi.fetchLearnCourse(slug),
    enabled: Boolean(slug),
    retry: false,
  });

export const useCourseReviews = (courseId: string) =>
  useQuery({
    queryKey: ['reviews', courseId],
    queryFn: () => catalogApi.fetchCourseReviews(courseId),
    enabled: Boolean(courseId),
  });

export const useMyReview = (courseId: string) =>
  useQuery({
    queryKey: ['my-review', courseId],
    queryFn: () => catalogApi.fetchMyReview(courseId),
    enabled: Boolean(courseId),
  });

export const useSubmitReview = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, rating, comment }: { courseId: string; rating: number; comment: string }) =>
      catalogApi.submitReview(courseId, { rating, comment }),
    onSuccess: (_review, variables) => {
      queryClient.invalidateQueries({ queryKey: ['reviews', variables.courseId] });
      queryClient.invalidateQueries({ queryKey: ['my-review', variables.courseId] });
      queryClient.invalidateQueries({ queryKey: ['course'] });
    },
  });
};
