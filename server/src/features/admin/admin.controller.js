import { asyncHandler } from '../../middleware/asyncHandler.js';
import { adminService } from './admin.service.js';

export const listCourses = asyncHandler(async (req, res) => {
  const data = await adminService.listCourses(req.query);
  res.status(200).json({ success: true, data });
});

export const setApproval = asyncHandler(async (req, res) => {
  const course = await adminService.setApproval(req.user.id, req.params.courseId, req.body);
  res.status(200).json({ success: true, data: { course } });
});

export const setFeatured = asyncHandler(async (req, res) => {
  const course = await adminService.setFeatured(req.user.id, req.params.courseId, req.body);
  res.status(200).json({ success: true, data: { course } });
});

export const listUsers = asyncHandler(async (req, res) => {
  const data = await adminService.listUsers(req.query);
  res.status(200).json({ success: true, data });
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await adminService.updateUser(req.user.id, req.params.userId, req.body);
  res.status(200).json({ success: true, data: { user } });
});

export const getDashboard = asyncHandler(async (req, res) => {
  const data = await adminService.getDashboard();
  res.status(200).json({ success: true, data });
});

export const listAuditLogs = asyncHandler(async (req, res) => {
  const data = await adminService.listAuditLogs(req.query);
  res.status(200).json({ success: true, data });
});

export const exportCoursesCSV = asyncHandler(async (req, res) => {
  const csv = await adminService.exportCoursesCSV();
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="courses.csv"');
  res.status(200).send(csv);
});

export const exportUsersCSV = asyncHandler(async (req, res) => {
  const csv = await adminService.exportUsersCSV();
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="users.csv"');
  res.status(200).send(csv);
});
