import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Search, User as UserIcon, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Logo } from '@/components/common/Logo';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/features/auth/AuthContext';

export function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === '/';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleNavSearch = (e) => {
    e.preventDefault();
    const q = navSearch.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };

  const renderRoleLinks = (onNavigate) => {
    if (user?.role === 'admin') {
      return (
        <>
          <Link to="/admin/dashboard" onClick={onNavigate} className="hover:text-[#111827]">
            Admin Dashboard
          </Link>
          <Link to="/admin/courses?status=pending" onClick={onNavigate} className="hover:text-[#111827]">
            Pending Courses
          </Link>
          <Link to="/admin/users" onClick={onNavigate} className="hover:text-[#111827]">
            Users
          </Link>
          <Link to="/admin/categories" onClick={onNavigate} className="hover:text-[#111827]">
            Categories
          </Link>
        </>
      );
    }

    if (user?.role === 'teacher') {
      return (
        <>
          <Link to="/explore" onClick={onNavigate} className="hover:text-[#111827]">
            Explore
          </Link>
          <Link to="/categories" onClick={onNavigate} className="hover:text-[#111827]">
            Categories
          </Link>
          <Link to="/instructor/courses" onClick={onNavigate} className="hover:text-[#111827]">
            My Courses
          </Link>
          <Link to="/teacher/dashboard" onClick={onNavigate} className="hover:text-[#111827]">
            Dashboard
          </Link>
        </>
      );
    }

    if (user?.role === 'student') {
      return (
        <>
          <Link to="/explore" onClick={onNavigate} className="hover:text-[#111827]">
            Explore
          </Link>
          <Link to="/categories" onClick={onNavigate} className="hover:text-[#111827]">
            Categories
          </Link>
          <Link to="/my-learning" onClick={onNavigate} className="hover:text-[#111827]">
            My Learning
          </Link>
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              toast.info(
                'Teacher accounts need a separate signup. Please log out and register as a Teacher.'
              );
            }}
            className="cursor-pointer text-left hover:text-[#111827]"
          >
            Teach
          </button>
        </>
      );
    }

    return (
      <>
        <Link to="/explore" onClick={onNavigate} className="hover:text-[#111827]">
          Explore
        </Link>
        <Link to="/categories" onClick={onNavigate} className="hover:text-[#111827]">
          Categories
        </Link>
        <Link to="/register?role=teacher" onClick={onNavigate} className="hover:text-[#111827]">
          Teach
        </Link>
        <Link to="/about" onClick={onNavigate} className="hover:text-[#111827]">
          About
        </Link>
      </>
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFB]">
      <header className="sticky top-0 z-40 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Logo />
            <nav className="hidden items-center gap-5 text-sm font-medium text-[#4B5563] md:flex">
              {renderRoleLinks()}
            </nav>
          </div>

          {!isHome && (
            <form onSubmit={handleNavSearch} className="hidden flex-1 max-w-md items-center md:flex">
              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
                <input
                  type="search"
                  value={navSearch}
                  onChange={(e) => setNavSearch(e.target.value)}
                  placeholder="Search courses, topics, or instructors..."
                  className="h-9 w-full rounded-md border border-[#E5E7EB] bg-[#FAFAFB] pl-9 pr-3 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
            </form>
          )}

          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated ? (
              <>
                <Badge variant="primary" className="capitalize">
                  {user.role}
                </Badge>
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111827]">
                  <UserIcon className="h-4 w-4 text-[#4B5563]" />
                  {user.name}
                </span>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Log in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get started</Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="inline-flex items-center justify-center rounded-md p-2 text-[#4B5563] hover:bg-[#F3F4F6] md:hidden"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#E5E7EB] bg-white px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-3 text-sm font-medium text-[#4B5563]">
              {renderRoleLinks(() => setMobileOpen(false))}
              {isAuthenticated ? (
                <div className="mt-2 flex items-center justify-between border-t border-[#E5E7EB] pt-3">
                  <div className="flex items-center gap-2">
                    <Badge variant="primary" className="capitalize">
                      {user.role}
                    </Badge>
                    <span className="text-sm font-medium text-[#111827]">{user.name}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setMobileOpen(false);
                      handleLogout();
                    }}
                  >
                    <LogOut className="h-4 w-4" />
                    Log out
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2 pt-2">
                  <Link to="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" className="w-full" size="sm">
                      Log in
                    </Button>
                  </Link>
                  <Link to="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full" size="sm">
                      Get started
                    </Button>
                  </Link>
                </div>
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#E5E7EB] bg-white py-12">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="space-y-3">
            <Logo size="sm" />
            <p className="text-sm text-[#4B5563]">
              Learn practical skills from industry instructors with structured courses and verified progress.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[#111827]">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm text-[#4B5563]">
              <li><Link to="/explore" className="hover:text-[#111827]">Explore Courses</Link></li>
              <li><Link to="/categories" className="hover:text-[#111827]">Categories</Link></li>
              <li><Link to="/about" className="hover:text-[#111827]">About Learnify</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[#111827]">Support</h4>
            <ul className="mt-3 space-y-2 text-sm text-[#4B5563]">
              <li><Link to="/contact" className="hover:text-[#111827]">Contact Us</Link></li>
              <li><Link to="/terms" className="hover:text-[#111827]">Terms & Conditions</Link></li>
              <li><Link to="/privacy" className="hover:text-[#111827]">Privacy Policy</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[#111827]">Account</h4>
            <ul className="mt-3 space-y-2 text-sm text-[#4B5563]">
              <li><Link to="/login" className="hover:text-[#111827]">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-[#111827]">Create Account</Link></li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-10 flex max-w-7xl flex-col gap-2 border-t border-[#E5E7EB] px-4 pt-6 text-xs text-[#6B7280] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} Learnify. All rights reserved.</span>
          <span>
            Some courses are curated from free YouTube content with full credit to the original
            creators. Paid courses are demo courses and no real money is charged.
          </span>
        </div>
      </footer>
    </div>
  );
}
