import { apiClient } from './client';
import { toErrorMessage } from './errors';
import type { ApiResponse } from '@/types';
import type { InstructorDashboard, StudentDashboard } from '@/types/course';

export const fetchStudentDashboard = async (): Promise<StudentDashboard> => {
  try {
    const res = await apiClient.get<ApiResponse<StudentDashboard>>('/student/dashboard');
    return res.data.data!;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const fetchInstructorDashboard = async (): Promise<InstructorDashboard> => {
  try {
    const res = await apiClient.get<ApiResponse<InstructorDashboard>>('/instructor/dashboard');
    return res.data.data!;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};
