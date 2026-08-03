import { asyncHandler } from '../../middleware/asyncHandler.js';
import { notificationService } from './notification.service.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const data = await notificationService.listForUser(req.user.id, req.query);
  res.status(200).json({ success: true, data });
});

export const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await notificationService.unreadCount(req.user.id);
  res.status(200).json({ success: true, data: { count } });
});

export const markRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markRead(req.user.id, req.params.id);
  res.status(200).json({ success: true, data: { notification } });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await notificationService.markAllRead(req.user.id);
  res.status(200).json({ success: true, data: { updated: true } });
});
