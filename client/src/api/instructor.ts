import { apiClient } from './client';
import { toErrorMessage } from './errors';
import type { ApiResponse } from '@/types';
import type { CourseDetail, CourseFormData, CourseLesson, CourseListItem, CourseModule, LessonFormData } from '@/types/course';

export interface InstructorCoursesResponse {
  courses: CourseListItem[];
}

export const fetchInstructorCourses = async (): Promise<CourseListItem[]> => {
  try {
    const res = await apiClient.get<ApiResponse<InstructorCoursesResponse>>('/instructor/courses');
    return res.data.data?.courses ?? [];
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const fetchInstructorCourse = async (courseId: string): Promise<CourseDetail> => {
  try {
    const res = await apiClient.get<ApiResponse<{ course: CourseDetail }>>(`/instructor/courses/${courseId}`);
    return res.data.data!.course;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const createCourse = async (payload: { title: string; category: string }): Promise<CourseDetail> => {
  try {
    const res = await apiClient.post<ApiResponse<{ course: CourseDetail }>>('/instructor/courses', payload);
    return res.data.data!.course;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const updateCourse = async (courseId: string, payload: Partial<CourseFormData>): Promise<CourseDetail> => {
  try {
    const res = await apiClient.patch<ApiResponse<{ course: CourseDetail }>>(`/instructor/courses/${courseId}`, payload);
    return res.data.data!.course;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const deleteCourse = async (courseId: string): Promise<void> => {
  try {
    await apiClient.delete(`/instructor/courses/${courseId}`);
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const publishCourse = async (courseId: string): Promise<CourseDetail> => {
  try {
    const res = await apiClient.post<ApiResponse<{ course: CourseDetail }>>(`/instructor/courses/${courseId}/publish`);
    return res.data.data!.course;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const addModule = async (courseId: string, title: string): Promise<CourseModule> => {
  try {
    const res = await apiClient.post<ApiResponse<{ module: CourseModule }>>(`/instructor/courses/${courseId}/modules`, { title });
    return res.data.data!.module;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const updateModule = async (courseId: string, moduleId: string, title: string): Promise<CourseModule> => {
  try {
    const res = await apiClient.patch<ApiResponse<{ module: CourseModule }>>(
      `/instructor/courses/${courseId}/modules/${moduleId}`,
      { title }
    );
    return res.data.data!.module;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const deleteModule = async (courseId: string, moduleId: string): Promise<void> => {
  try {
    await apiClient.delete(`/instructor/courses/${courseId}/modules/${moduleId}`);
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const addLesson = async (
  courseId: string,
  moduleId: string,
  payload: LessonFormData
): Promise<CourseLesson> => {
  try {
    const res = await apiClient.post<ApiResponse<{ lesson: CourseLesson }>>(
      `/instructor/courses/${courseId}/modules/${moduleId}/lessons`,
      payload
    );
    return res.data.data!.lesson;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const updateLesson = async (
  courseId: string,
  moduleId: string,
  lessonId: string,
  payload: Partial<LessonFormData>
): Promise<CourseLesson> => {
  try {
    const res = await apiClient.patch<ApiResponse<{ lesson: CourseLesson }>>(
      `/instructor/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`,
      payload
    );
    return res.data.data!.lesson;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const deleteLesson = async (courseId: string, moduleId: string, lessonId: string): Promise<void> => {
  try {
    await apiClient.delete(`/instructor/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`);
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};
