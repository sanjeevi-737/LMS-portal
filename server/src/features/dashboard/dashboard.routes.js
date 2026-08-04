import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize, authorizeInstructor } from '../../middleware/authorize.js';
import * as dashboardController from './dashboard.controller.js';

const router = Router();

router.get(
  '/student/dashboard',
  authenticate,
  authorize('student', 'instructor', 'admin'),
  dashboardController.studentDashboard
);
router.get(
  '/instructor/dashboard',
  authenticate,
  authorizeInstructor,
  dashboardController.instructorDashboard
);

export default router;
