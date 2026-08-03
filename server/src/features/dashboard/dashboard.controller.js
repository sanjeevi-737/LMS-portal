import { asyncHandler } from '../../middleware/asyncHandler.js';
import { dashboardService } from './dashboard.service.js';

export const studentDashboard = asyncHandler(async (req, res) => {
  const data = await dashboardService.studentDashboard(req.user.id);
  res.status(200).json({ success: true, data });
});

export const instructorDashboard = asyncHandler(async (req, res) => {
  const data = await dashboardService.instructorDashboard(req.user.id);
  res.status(200).json({ success: true, data });
});
