import { Route, Routes } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { HomePage } from '@/pages/public/HomePage';
import { EmptyState } from '@/components/common/EmptyState';

function PlaceholderPage({ title }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <EmptyState
        title={title}
        description="This page is scaffolded in Phase 3 and will be implemented in upcoming milestones."
      />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/explore" element={<PlaceholderPage title="Explore Courses" />} />
        <Route path="/categories" element={<PlaceholderPage title="Course Categories" />} />
        <Route path="/about" element={<PlaceholderPage title="About Learnify" />} />
        <Route path="/contact" element={<PlaceholderPage title="Contact Learnify" />} />
        <Route path="/terms" element={<PlaceholderPage title="Terms & Conditions" />} />
        <Route path="/privacy" element={<PlaceholderPage title="Privacy Policy" />} />
        <Route path="/login" element={<PlaceholderPage title="Sign In" />} />
        <Route path="/register" element={<PlaceholderPage title="Create Account" />} />
        <Route path="*" element={<PlaceholderPage title="404 — Page Not Found" />} />
      </Route>
    </Routes>
  );
}
