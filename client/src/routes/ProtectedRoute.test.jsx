import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const mockAuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
};

vi.mock('@/features/auth/AuthContext', () => ({
  useAuth: () => mockAuthState,
}));

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    Navigate: ({ to, state }) => (
      <div data-redirect={to} data-from={state?.from?.pathname || ''}>
        Redirect to {to}
      </div>
    ),
  };
});

const { ProtectedRoute, RoleRoute, getDashboardPath } = await import('./ProtectedRoute.jsx');

function renderRoute(initialPath) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<div>Login Page</div>} />
        <Route element={<ProtectedRoute />}>
          <Route element={<RoleRoute allowedRoles={['student', 'teacher']} />}>
            <Route path="/my-learning" element={<div>Student Page</div>} />
            <Route path="/student/wishlist" element={<div>Wishlist Page</div>} />
          </Route>
          <Route element={<RoleRoute allowedRoles={['teacher']} />}>
            <Route path="/teacher/dashboard" element={<div>Teacher Page</div>} />
          </Route>
          <Route element={<RoleRoute allowedRoles={['admin']} />}>
            <Route path="/admin/dashboard" element={<div>Admin Page</div>} />
          </Route>
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('Route protection & role redirects', () => {
  it('redirects logged-out guests from /my-learning, /teacher/*, and /admin/* to /login', () => {
    mockAuthState.user = null;
    mockAuthState.isAuthenticated = false;
    mockAuthState.isLoading = false;

    expect(renderRoute('/my-learning')).toContain('Redirect to /login');
    expect(renderRoute('/teacher/dashboard')).toContain('Redirect to /login');
    expect(renderRoute('/admin/dashboard')).toContain('Redirect to /login');
  });

  it('redirects students away from teacher and admin routes to /my-learning', () => {
    mockAuthState.user = { _id: 's1', role: 'student' };
    mockAuthState.isAuthenticated = true;

    expect(renderRoute('/my-learning')).toContain('Student Page');
    expect(renderRoute('/teacher/dashboard')).toContain('Redirect to /my-learning');
    expect(renderRoute('/admin/dashboard')).toContain('Redirect to /my-learning');
  });

  it('redirects admins away from /my-learning and /student/* to /admin/dashboard, while allowing teachers', () => {
    mockAuthState.user = { _id: 'a1', role: 'admin' };
    mockAuthState.isAuthenticated = true;

    expect(renderRoute('/my-learning')).toContain('Redirect to /admin/dashboard');
    expect(renderRoute('/student/wishlist')).toContain('Redirect to /admin/dashboard');

    mockAuthState.user = { _id: 't1', role: 'teacher' };
    expect(renderRoute('/my-learning')).toContain('Student Page');
  });

  it('maps each role to its expected dashboard path', () => {
    expect(getDashboardPath('student')).toBe('/my-learning');
    expect(getDashboardPath('teacher')).toBe('/teacher/dashboard');
    expect(getDashboardPath('admin')).toBe('/admin/dashboard');
  });
});
