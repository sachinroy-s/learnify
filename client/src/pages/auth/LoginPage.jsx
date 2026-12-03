import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { authService } from '@/services/auth.service';
import { useAuth } from '@/features/auth/AuthContext';
import { getDashboardPath } from '@/routes/ProtectedRoute';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const DEV_ROLES = [
  { label: 'Student', role: 'student' },
  { label: 'Teacher', role: 'teacher' },
  { label: 'Admin', role: 'admin' },
];

export function LoginPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname;
  const [devLoadingRole, setDevLoadingRole] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values) => {
    try {
      const res = await authService.login(values);
      const loggedInUser = res.data.user;
      setUser(loggedInUser);
      toast.success(`Welcome back, ${loggedInUser.name}`);
      navigate(from || getDashboardPath(loggedInUser.role), { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to sign in');
    }
  };

  const handleQuickLogin = async (role) => {
    setDevLoadingRole(role);
    try {
      const res = await authService.devLogin(role);
      const loggedInUser = res.data.user;
      setUser(loggedInUser);
      toast.success(`Signed in as ${loggedInUser.name}`);
      navigate(from || getDashboardPath(loggedInUser.role), { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Dev sign-in failed');
    } finally {
      setDevLoadingRole(null);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <Card className="w-full">
        <CardHeader>
          <h1 className="text-2xl font-bold text-[#111827]">Sign in to Learnify</h1>
          <p className="mt-1 text-sm text-[#4B5563]">Sign in as a Student, Teacher, or Admin</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">Email</label>
              <Input type="email" placeholder="you@example.com" error={errors.email} {...register('email')} />
              {errors.email && <p className="mt-1 text-xs text-[#DC2626]">{errors.email.message}</p>}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-medium text-[#111827]">Password</label>
                <Link to="/forgot-password" className="text-xs font-medium text-[#2563EB] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <Input type="password" placeholder="••••••••" error={errors.password} {...register('password')} />
              {errors.password && <p className="mt-1 text-xs text-[#DC2626]">{errors.password.message}</p>}
            </div>

            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              Sign in
            </Button>
          </form>

          {import.meta.env.DEV && (
            <div className="mt-5 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                Dev Quick Sign-In
              </p>
              <div className="grid grid-cols-3 gap-2">
                {DEV_ROLES.map((item) => (
                  <Button
                    key={item.role}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    disabled={isSubmitting || Boolean(devLoadingRole)}
                    isLoading={devLoadingRole === item.role}
                    onClick={() => handleQuickLogin(item.role)}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            </div>
          )}

          <p className="mt-5 text-center text-sm text-[#4B5563]">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-medium text-[#2563EB] hover:underline">
              Create account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
