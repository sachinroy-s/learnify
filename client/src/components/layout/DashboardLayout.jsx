import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { Logo } from '@/components/common/Logo';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/AuthContext';

export function DashboardLayout({ title, navItems = [] }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="flex min-h-screen bg-[#FAFAFB]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E5E7EB] bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-[#E5E7EB] px-5">
          <Logo to="/" size="sm" />
        </div>
        <div className="border-b border-[#E5E7EB] px-4 py-3">
          <Link to="/" className="block text-xs font-medium text-[#4B5563] hover:text-[#111827]">
            ← Back to Marketplace
          </Link>
        </div>
        <nav className="flex-1 space-y-1 p-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#EFF6FF] text-[#2563EB]'
                      : 'text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]'
                  }`
                }
              >
                {Icon && <Icon className="h-4 w-4" />}
                {item.label}
              </NavLink>
            );
          })}
        </nav>
        <div className="border-t border-[#E5E7EB] p-4">
          <Link to="/" className="block text-xs font-medium text-[#4B5563] hover:text-[#111827]">
            ← Back to Marketplace
          </Link>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 flex w-64 flex-col bg-white">
            <div className="flex h-16 items-center justify-between border-b border-[#E5E7EB] px-5">
              <Logo to="/" size="sm" />
              <button type="button" onClick={() => setSidebarOpen(false)}>
                <X className="h-5 w-5 text-[#4B5563]" />
              </button>
            </div>
            <div className="border-b border-[#E5E7EB] px-4 py-3">
              <Link
                to="/"
                onClick={() => setSidebarOpen(false)}
                className="block text-xs font-medium text-[#4B5563] hover:text-[#111827]"
              >
                ← Back to Marketplace
              </Link>
            </div>
            <nav className="flex-1 space-y-1 p-4">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium ${
                        isActive
                          ? 'bg-[#EFF6FF] text-[#2563EB]'
                          : 'text-[#4B5563] hover:bg-[#F3F4F6]'
                      }`
                    }
                  >
                    {Icon && <Icon className="h-4 w-4" />}
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E5E7EB] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md p-2 text-[#4B5563] hover:bg-[#F3F4F6] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-base font-semibold text-[#111827]">{title}</h1>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/explore">
              <Button variant="outline" size="sm">
                Browse courses
              </Button>
            </Link>
            {user && (
              <>
                <Badge variant="primary" className="capitalize">
                  {user.role}
                </Badge>
                <span className="hidden text-sm font-medium text-[#111827] sm:inline">
                  {user.name}
                </span>
              </>
            )}
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Log out</span>
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
