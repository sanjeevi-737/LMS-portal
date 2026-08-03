import { Router } from 'express';
import authRoutes from '../features/auth/auth.routes.js';
import categoryRoutes from '../features/categories/category.routes.js';
import { publicRouter as coursePublicRoutes, instructorRouter as courseInstructorRoutes } from '../features/courses/course.routes.js';
import enrollmentRoutes from '../features/enrollments/enrollment.routes.js';
import reviewRoutes from '../features/reviews/review.routes.js';
import wishlistRoutes from '../features/wishlist/wishlist.routes.js';
import dashboardRoutes from '../features/dashboard/dashboard.routes.js';
import paymentRoutes from '../features/payments/payment.routes.js';
import notificationRoutes from '../features/notifications/notification.routes.js';
import couponRoutes from '../features/coupons/coupon.routes.js';
import adminRoutes from '../features/admin/admin.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/courses', coursePublicRoutes);
router.use('/courses', reviewRoutes);
router.use('/instructor/courses', courseInstructorRoutes);
router.use('/enrollments', enrollmentRoutes);
router.use('/wishlist', wishlistRoutes);
router.use('/payments', paymentRoutes);
router.use('/notifications', notificationRoutes);
router.use('/admin/coupons', couponRoutes);
router.use('/admin', adminRoutes);
router.use('/', dashboardRoutes);

export default router;
