import { apiClient } from './client';
import { toErrorMessage } from './errors';
import type { ApiResponse } from '@/types';
import type { Enrollment } from '@/types/course';

export const enrollInCourse = async (courseId: string): Promise<Enrollment> => {
  try {
    const res = await apiClient.post<ApiResponse<{ enrollment: Enrollment }>>('/enrollments', { courseId });
    return res.data.data!.enrollment;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const fetchMyEnrollments = async (): Promise<Enrollment[]> => {
  try {
    const res = await apiClient.get<ApiResponse<{ enrollments: Enrollment[] }>>('/enrollments');
    return res.data.data?.enrollments ?? [];
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const updateLessonProgress = async (courseId: string, lessonId: string): Promise<Enrollment> => {
  try {
    const res = await apiClient.patch<ApiResponse<{ enrollment: Enrollment }>>(`/enrollments/${courseId}/progress`, {
      lessonId,
    });
    return res.data.data!.enrollment;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};
