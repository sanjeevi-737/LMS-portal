import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import * as adminController from './admin.controller.js';
import {
  courseApprovalValidation,
  courseFeatureValidation,
  userUpdateValidation,
  auditLogsValidation,
} from './admin.validation.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/courses', adminController.listCourses);
router.patch('/courses/:courseId/approval', courseApprovalValidation, validate, adminController.setApproval);
router.patch('/courses/:courseId/feature', courseFeatureValidation, validate, adminController.setFeatured);
router.get('/users', adminController.listUsers);
router.patch('/users/:userId', userUpdateValidation, validate, adminController.updateUser);
router.get('/dashboard', adminController.getDashboard);
router.get('/audit-logs', auditLogsValidation, validate, adminController.listAuditLogs);
router.get('/export/courses.csv', adminController.exportCoursesCSV);
router.get('/export/users.csv', adminController.exportUsersCSV);

export default router;
