import { Route, Routes } from 'react-router-dom';
import {
  Award,
  Bell,
  BookOpen,
  CreditCard,
  FileCheck2,
  FolderTree,
  Heart,
  LayoutDashboard,
  MessageSquare,
  PlusCircle,
  ShieldAlert,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { GuestRoute, ProtectedRoute, RoleRoute } from '@/routes/ProtectedRoute';
import { HomePage } from '@/pages/public/HomePage';
import { ExploreCoursesPage } from '@/pages/public/ExploreCoursesPage';
import { CategoriesPage } from '@/pages/public/CategoriesPage';
import { CourseDetailsPage } from '@/pages/public/CourseDetailsPage';
import { InstructorProfilePage } from '@/pages/public/InstructorProfilePage';
import { AboutPage } from '@/pages/public/AboutPage';
import { ContactPage } from '@/pages/public/ContactPage';
import { PrivacyPage, TermsPage } from '@/pages/public/LegalPages';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { VerifyEmailPage } from '@/pages/auth/VerifyEmailPage';
import { CertificateVerifyPage } from '@/pages/public/CertificateVerifyPage';
import { ApplyInstructorPage } from '@/pages/instructor/ApplyInstructorPage';
import { InstructorDashboardPage } from '@/pages/instructor/InstructorDashboardPage';
import { InstructorCoursesPage } from '@/pages/instructor/InstructorCoursesPage';
import { CourseBuilderPage } from '@/pages/instructor/CourseBuilderPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { AdminApplicationsPage } from '@/pages/admin/AdminApplicationsPage';
import { AdminCoursesPage } from '@/pages/admin/AdminCoursesPage';
import { AdminCategoriesPage } from '@/pages/admin/AdminCategoriesPage';
import { AdminReviewsPage } from '@/pages/admin/AdminReviewsPage';
import { AdminAuditLogsPage } from '@/pages/admin/AdminAuditLogsPage';
import { StudentDashboardPage } from '@/pages/student/StudentDashboardPage';
import { CheckoutPage } from '@/pages/student/CheckoutPage';
import { VideoPlayerPage } from '@/pages/student/VideoPlayerPage';
import { WishlistPage } from '@/pages/student/WishlistPage';
import { CertificatesPage } from '@/pages/student/CertificatesPage';
import { NotificationsPage } from '@/pages/student/NotificationsPage';
import { ProfilePage } from '@/pages/student/ProfilePage';
import { PaymentHistoryPage } from '@/pages/student/PaymentHistoryPage';
import { EmptyState } from '@/components/common/EmptyState';

const STUDENT_NAV = [
  { to: '/my-learning', label: 'My Learning', icon: BookOpen, end: true },
  { to: '/student/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/student/certificates', label: 'Certificates', icon: Award },
  { to: '/student/payments', label: 'Payments', icon: CreditCard },
  { to: '/student/notifications', label: 'Notifications', icon: Bell },
  { to: '/student/profile', label: 'Profile', icon: UserIcon },
];

const INSTRUCTOR_NAV = [
  { to: '/teacher/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/instructor/courses', label: 'My Courses', icon: BookOpen },
  { to: '/instructor/courses/new', label: 'Create Course', icon: PlusCircle },
];

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/applications', label: 'Instructor Apps', icon: FileCheck2 },
  { to: '/admin/courses', label: 'Courses', icon: BookOpen },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: ShieldAlert },
];

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <EmptyState title="404 — Page Not Found" description="The page you requested does not exist." />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Website */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/explore" element={<ExploreCoursesPage />} />
        <Route path="/search" element={<ExploreCoursesPage />} />
        <Route path="/categories" element={<CategoriesPage />} />
        <Route path="/courses/:slug" element={<CourseDetailsPage />} />
        <Route path="/instructors/:id" element={<InstructorProfilePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/verify/:certificateNumber" element={<CertificateVerifyPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/teach" element={<ApplyInstructorPage />} />
          <Route element={<RoleRoute allowedRoles={['student']} />}>
            <Route path="/checkout/:courseId" element={<CheckoutPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Student Dashboard & Video Player */}
      <Route element={<ProtectedRoute />}>
        <Route path="/learn/:courseId" element={<VideoPlayerPage />} />
        <Route element={<RoleRoute allowedRoles={['student', 'teacher']} />}>
          <Route element={<DashboardLayout title="Student Learning Hub" navItems={STUDENT_NAV} />}>
            <Route path="/my-learning" element={<StudentDashboardPage />} />
            <Route path="/student" element={<StudentDashboardPage />} />
            <Route path="/student/wishlist" element={<WishlistPage />} />
            <Route path="/student/certificates" element={<CertificatesPage />} />
            <Route path="/student/payments" element={<PaymentHistoryPage />} />
            <Route path="/student/notifications" element={<NotificationsPage />} />
            <Route path="/student/profile" element={<ProfilePage />} />
          </Route>
        </Route>
      </Route>

      {/* Teacher Studio (admin does not create courses) */}
      <Route element={<ProtectedRoute />}>
        <Route element={<RoleRoute allowedRoles={['teacher']} />}>
          <Route element={<DashboardLayout title="Teacher Studio" navItems={INSTRUCTOR_NAV} />}>
            <Route path="/teacher/dashboard" element={<InstructorDashboardPage />} />
            <Route path="/instructor" element={<InstructorDashboardPage />} />
            <Route path="/instructor/courses" element={<InstructorCoursesPage />} />
            <Route path="/instructor/courses/new" element={<CourseBuilderPage />} />
            <Route path="/instructor/courses/:courseId" element={<CourseBuilderPage />} />
          </Route>
        </Route>
      </Route>

      {/* Admin Governance Console */}
      <Route element={<ProtectedRoute />}>
        <Route element={<RoleRoute allowedRoles={['admin']} />}>
          <Route element={<DashboardLayout title="Admin Console" navItems={ADMIN_NAV} />}>
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/applications" element={<AdminApplicationsPage />} />
            <Route path="/admin/courses" element={<AdminCoursesPage />} />
            <Route path="/admin/categories" element={<AdminCategoriesPage />} />
            <Route path="/admin/reviews" element={<AdminReviewsPage />} />
            <Route path="/admin/audit-logs" element={<AdminAuditLogsPage />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}
