import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import * as notificationController from './notification.controller.js';
import { notificationIdParamValidation } from './notification.validation.js';

const router = Router();

router.use(authenticate);

router.get('/', notificationController.listNotifications);
router.get('/unread-count', notificationController.getUnreadCount);
router.patch('/:id/read', notificationIdParamValidation, validate, notificationController.markRead);
router.patch('/read-all', notificationController.markAllRead);

export default router;
