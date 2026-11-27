import { Route, Routes } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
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
import { EmptyState } from '@/components/common/EmptyState';

function PlaceholderPage({ title }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <EmptyState
        title={title}
        description="This page is scaffolded and will be implemented in the upcoming milestone."
      />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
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
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="*" element={<PlaceholderPage title="404 — Page Not Found" />} />
      </Route>
    </Routes>
  );
}
