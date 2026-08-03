import { apiClient } from './client';
import { toErrorMessage } from './errors';
import type { ApiResponse } from '@/types';
import type { Category, CourseDetail, CourseListItem, CourseQuery, Enrollment, Pagination, Review } from '@/types/course';

export interface CoursesResponse {
  courses: CourseListItem[];
  pagination: Pagination;
}

export interface LearnCourseResponse {
  course: CourseDetail;
  enrollment: Enrollment;
}

const emptyPagination: Pagination = { page: 1, limit: 12, total: 0, pages: 0 };

export const fetchCategories = async (): Promise<Category[]> => {
  try {
    const res = await apiClient.get<ApiResponse<{ categories: Category[] }>>('/categories');
    return res.data.data?.categories ?? [];
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const fetchCourses = async (params: CourseQuery): Promise<CoursesResponse> => {
  try {
    const res = await apiClient.get<ApiResponse<CoursesResponse>>('/courses', { params });
    return res.data.data ?? { courses: [], pagination: emptyPagination };
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const fetchCourseBySlug = async (slug: string): Promise<CourseDetail> => {
  try {
    const res = await apiClient.get<ApiResponse<{ course: CourseDetail }>>(`/courses/${slug}`);
    return res.data.data!.course;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const fetchLearnCourse = async (slug: string): Promise<LearnCourseResponse> => {
  try {
    const res = await apiClient.get<ApiResponse<LearnCourseResponse>>(`/courses/learn/${slug}`);
    return res.data.data!;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const fetchCourseReviews = async (courseId: string): Promise<Review[]> => {
  try {
    const res = await apiClient.get<ApiResponse<Review[]>>(`/courses/${courseId}/reviews`);
    return res.data.data ?? [];
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const submitReview = async (courseId: string, payload: { rating: number; comment: string }): Promise<Review> => {
  try {
    const res = await apiClient.post<ApiResponse<{ review: Review }>>(`/courses/${courseId}/reviews`, payload);
    return res.data.data!.review;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const fetchMyReview = async (courseId: string): Promise<Review | null> => {
  try {
    const res = await apiClient.get<ApiResponse<{ review: Review | null }>>(`/courses/${courseId}/my-review`);
    return res.data.data?.review ?? null;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};


