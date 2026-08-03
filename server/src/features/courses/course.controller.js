import { asyncHandler } from '../../middleware/asyncHandler.js';
import { courseService } from './course.service.js';

export const listCourses = asyncHandler(async (req, res) => {
  const result = await courseService.listCourses(req.query);
  res.status(200).json({ success: true, data: result });
});

export const getCourseBySlug = asyncHandler(async (req, res) => {
  const viewer = req.user ? { id: req.user.id, role: req.user.role } : null;
  const course = await courseService.getCourseBySlug(req.params.slug, viewer);
  res.status(200).json({ success: true, data: { course } });
});

export const getLearnCourse = asyncHandler(async (req, res) => {
  const result = await courseService.getLearnCourse(req.user.id, req.params.slug);
  res.status(200).json({ success: true, data: result });
});

export const getMyCourses = asyncHandler(async (req, res) => {
  const courses = await courseService.getMyCourses(req.user.id, req.user.role === 'admin');
  res.status(200).json({ success: true, data: { courses } });
});

export const getCourseById = asyncHandler(async (req, res) => {
  const course = await courseService.getCourseById(req.user.id, req.params.courseId, req.user.role === 'admin');
  res.status(200).json({ success: true, data: { course } });
});

export const createCourse = asyncHandler(async (req, res) => {
  const course = await courseService.createCourse(req.user.id, req.body);
  res.status(201).json({ success: true, data: { course } });
});

export const updateCourse = asyncHandler(async (req, res) => {
  const course = await courseService.updateCourse(req.user.id, req.params.courseId, req.body, req.user.role === 'admin');
  res.status(200).json({ success: true, data: { course } });
});

export const deleteCourse = asyncHandler(async (req, res) => {
  await courseService.deleteCourse(req.user.id, req.params.courseId, req.user.role === 'admin');
  res.status(200).json({ success: true, message: 'Course deleted' });
});

export const publishCourse = asyncHandler(async (req, res) => {
  const course = await courseService.publishCourse(req.user.id, req.params.courseId, req.user.role === 'admin');
  res.status(200).json({ success: true, data: { course } });
});

export const addModule = asyncHandler(async (req, res) => {
  const module = await courseService.addModule(req.user.id, req.params.courseId, req.body, req.user.role === 'admin');
  res.status(201).json({ success: true, data: { module } });
});

export const updateModule = asyncHandler(async (req, res) => {
  const module = await courseService.updateModule(
    req.user.id,
    req.params.courseId,
    req.params.moduleId,
    req.body,
    req.user.role === 'admin'
  );
  res.status(200).json({ success: true, data: { module } });
});

export const deleteModule = asyncHandler(async (req, res) => {
  await courseService.deleteModule(
    req.user.id,
    req.params.courseId,
    req.params.moduleId,
    req.user.role === 'admin'
  );
  res.status(200).json({ success: true, message: 'Module deleted' });
});

export const addLesson = asyncHandler(async (req, res) => {
  const lesson = await courseService.addLesson(
    req.user.id,
    req.params.courseId,
    req.params.moduleId,
    req.body,
    req.user.role === 'admin'
  );
  res.status(201).json({ success: true, data: { lesson } });
});

export const updateLesson = asyncHandler(async (req, res) => {
  const lesson = await courseService.updateLesson(
    req.user.id,
    req.params.courseId,
    req.params.moduleId,
    req.params.lessonId,
    req.body,
    req.user.role === 'admin'
  );
  res.status(200).json({ success: true, data: { lesson } });
});

export const deleteLesson = asyncHandler(async (req, res) => {
  await courseService.deleteLesson(
    req.user.id,
    req.params.courseId,
    req.params.moduleId,
    req.params.lessonId,
    req.user.role === 'admin'
  );
  res.status(200).json({ success: true, message: 'Lesson deleted' });
});
