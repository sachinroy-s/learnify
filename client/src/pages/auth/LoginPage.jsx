import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Check } from 'lucide-react';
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

export const ROLE_OPTIONS = [
  { value: 'student', label: 'Student' },
  { value: 'teacher', label: 'Teacher' },
  { value: 'admin', label: 'Admin' },
];

export function RoleSelector({ value, onChange, disabled = false }) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-[#111827]">Sign in as</p>
      <div role="group" aria-label="Sign in as" className="grid grid-cols-3 gap-2">
        {ROLE_OPTIONS.map((option) => {
          const isSelected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isSelected}
              disabled={disabled}
              onClick={() => onChange(option.value)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 ${
                isSelected
                  ? 'border-[#2563EB] bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
                  : 'border-[#D1D5DB] bg-white text-[#374151] hover:border-[#9CA3AF] hover:bg-[#F9FAFB]'
              }`}
            >
              {isSelected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function LoginPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname;
  const [selectedRole, setSelectedRole] = useState('student');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const selectedRoleLabel =
    ROLE_OPTIONS.find((item) => item.value === selectedRole)?.label || 'Student';

  const onSubmit = async (values) => {
    try {
      const res = await authService.login({ ...values, role: selectedRole });
      const loggedInUser = res.data.user;
      setUser(loggedInUser);
      toast.success(`Welcome back, ${loggedInUser.name}`);
      navigate(from || getDashboardPath(loggedInUser.role), { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to sign in');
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
            <RoleSelector
              value={selectedRole}
              onChange={setSelectedRole}
              disabled={isSubmitting}
            />

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">Email</label>
              <Input
                type="email"
                placeholder="you@example.com"
                autoComplete={import.meta.env.DEV ? 'off' : 'username'}
                error={errors.email}
                {...register('email')}
              />
              {errors.email && <p className="mt-1 text-xs text-[#DC2626]">{errors.email.message}</p>}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-medium text-[#111827]">Password</label>
                <Link to="/forgot-password" className="text-xs font-medium text-[#2563EB] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <Input
                type="password"
                placeholder="••••••••"
                autoComplete={import.meta.env.DEV ? 'new-password' : 'current-password'}
                error={errors.password}
                {...register('password')}
              />
              {errors.password && <p className="mt-1 text-xs text-[#DC2626]">{errors.password.message}</p>}
            </div>

            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              Sign in as {selectedRoleLabel}
            </Button>
          </form>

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
