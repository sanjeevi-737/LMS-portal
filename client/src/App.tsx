import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';
import { HomePage } from '@/features/home/pages/HomePage';
import { BrowsePage } from '@/features/catalog/pages/BrowsePage';
import { CourseDetailPage } from '@/features/catalog/pages/CourseDetailPage';
import { MyLearningPage } from '@/features/learning/pages/MyLearningPage';
import { LearnPage } from '@/features/learning/pages/LearnPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { InstructorPortalPage } from '@/features/instructor/pages/InstructorPortalPage';
import { InstructorCoursesPage } from '@/features/instructor/pages/InstructorCoursesPage';
import { InstructorCourseEditorPage } from '@/features/instructor/pages/InstructorCourseEditorPage';
import { InstructorAnalyticsPage } from '@/features/instructor/pages/InstructorAnalyticsPage';
import { PaymentSuccessPage } from '@/features/payments/pages/PaymentSuccessPage';
import { PaymentCancelPage } from '@/features/payments/pages/PaymentCancelPage';
import { OrdersPage } from '@/features/payments/pages/OrdersPage';
import { WishlistPage } from '@/features/wishlist/pages/WishlistPage';
import { AdminOverviewPage } from '@/features/admin/pages/AdminOverviewPage';
import { AdminCoursesPage } from '@/features/admin/pages/AdminCoursesPage';
import { AdminUsersPage } from '@/features/admin/pages/AdminUsersPage';
import { AdminCouponsPage } from '@/features/admin/pages/AdminCouponsPage';
import { AdminAuditLogsPage } from '@/features/admin/pages/AdminAuditLogsPage';
import { MainLayout } from '@/layouts/MainLayout';
import { InstructorLayout } from '@/layouts/InstructorLayout';
import { AdminLayout } from '@/layouts/AdminLayout';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { PublicRoute } from '@/routes/PublicRoute';
import { InstructorRoute } from '@/routes/InstructorRoute';
import { AdminRoute } from '@/routes/AdminRoute';

export const App = () => (
  <>
    <Routes>
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/courses" element={<BrowsePage />} />
        <Route path="/courses/:slug" element={<CourseDetailPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/my-learning" element={<MyLearningPage />} />
          <Route path="/learn/:slug" element={<LearnPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/payment/success" element={<PaymentSuccessPage />} />
          <Route path="/payment/cancel" element={<PaymentCancelPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />

          <Route element={<AdminRoute />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminOverviewPage />} />
              <Route path="/admin/courses" element={<AdminCoursesPage />} />
              <Route path="/admin/users" element={<AdminUsersPage />} />
              <Route path="/admin/coupons" element={<AdminCouponsPage />} />
              <Route path="/admin/audit" element={<AdminAuditLogsPage />} />
            </Route>
          </Route>

          <Route element={<InstructorRoute />}>
            <Route element={<InstructorLayout />}>
              <Route path="/instructor" element={<InstructorPortalPage />} />
              <Route path="/instructor/courses" element={<InstructorCoursesPage />} />
              <Route path="/instructor/courses/:courseId" element={<InstructorCourseEditorPage />} />
              <Route path="/instructor/analytics" element={<InstructorAnalyticsPage />} />
            </Route>
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    <Toaster
      position="top-right"
      toastOptions={{
        style: {
          borderRadius: '0.5rem',
          background: '#1e293b',
          color: '#f8fafc',
        },
      }}
    />
  </>
);


