import { asyncHandler } from '../../middleware/asyncHandler.js';
import { enrollmentService } from './enrollment.service.js';

export const enroll = asyncHandler(async (req, res) => {
  const enrollment = await enrollmentService.enroll(req.user.id, req.body.courseId);
  res.status(201).json({ success: true, data: { enrollment } });
});

export const myEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await enrollmentService.myEnrollments(req.user.id);
  res.status(200).json({ success: true, data: { enrollments } });
});

export const myEnrollment = asyncHandler(async (req, res) => {
  const enrollment = await enrollmentService.myEnrollment(req.user.id, req.params.courseId);
  res.status(200).json({ success: true, data: { enrollment } });
});

export const updateProgress = asyncHandler(async (req, res) => {
  const enrollment = await enrollmentService.updateProgress(
    req.user.id,
    req.params.courseId,
    req.body.lessonId
  );
  res.status(200).json({ success: true, data: { enrollment } });
});
