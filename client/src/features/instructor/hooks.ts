import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as instructorApi from '@/api/instructor';
import type { CourseFormData, LessonFormData } from '@/types/course';

export const useInstructorCourses = () =>
  useQuery({
    queryKey: ['instructor-courses'],
    queryFn: instructorApi.fetchInstructorCourses,
  });

export const useInstructorCourse = (courseId: string) =>
  useQuery({
    queryKey: ['instructor-course', courseId],
    queryFn: () => instructorApi.fetchInstructorCourse(courseId),
    enabled: Boolean(courseId),
  });

export const useCreateCourse = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { title: string; category: string }) => instructorApi.createCourse(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor-courses'] });
      queryClient.invalidateQueries({ queryKey: ['instructor-dashboard'] });
    },
  });
};

export const useUpdateCourse = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, payload }: { courseId: string; payload: Partial<CourseFormData> }) =>
      instructorApi.updateCourse(courseId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor-courses'] });
      queryClient.invalidateQueries({ queryKey: ['instructor-course'] });
      queryClient.invalidateQueries({ queryKey: ['instructor-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['course'] });
    },
  });
};

export const useDeleteCourse = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (courseId: string) => instructorApi.deleteCourse(courseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor-courses'] });
      queryClient.invalidateQueries({ queryKey: ['instructor-dashboard'] });
    },
  });
};

export const usePublishCourse = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (courseId: string) => instructorApi.publishCourse(courseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor-course'] });
      queryClient.invalidateQueries({ queryKey: ['instructor-courses'] });
      queryClient.invalidateQueries({ queryKey: ['instructor-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['course'] });
    },
  });
};

export const useAddModule = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, title }: { courseId: string; title: string }) =>
      instructorApi.addModule(courseId, title),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor-course'] });
    },
  });
};

export const useUpdateModule = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, moduleId, title }: { courseId: string; moduleId: string; title: string }) =>
      instructorApi.updateModule(courseId, moduleId, title),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor-course'] });
    },
  });
};

export const useDeleteModule = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, moduleId }: { courseId: string; moduleId: string }) =>
      instructorApi.deleteModule(courseId, moduleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor-course'] });
    },
  });
};

export const useAddLesson = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, moduleId, payload }: { courseId: string; moduleId: string; payload: LessonFormData }) =>
      instructorApi.addLesson(courseId, moduleId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor-course'] });
    },
  });
};

export const useUpdateLesson = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      courseId,
      moduleId,
      lessonId,
      payload,
    }: {
      courseId: string;
      moduleId: string;
      lessonId: string;
      payload: Partial<LessonFormData>;
    }) => instructorApi.updateLesson(courseId, moduleId, lessonId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor-course'] });
    },
  });
};

export const useDeleteLesson = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, moduleId, lessonId }: { courseId: string; moduleId: string; lessonId: string }) =>
      instructorApi.deleteLesson(courseId, moduleId, lessonId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor-course'] });
    },
  });
};
