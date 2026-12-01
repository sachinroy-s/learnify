import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { GraduationCap, BookOpen } from 'lucide-react';
import { authService } from '@/services/auth.service';
import { useAuth } from '@/features/auth/AuthContext';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
    role: z.enum(['student', 'instructor']).default('student'),
    headline: z.string().trim().max(120).optional().default(''),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export function RegisterPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'student', headline: '' },
  });

  const selectedRole = watch('role');

  const onSubmit = async ({ name, email, password, role, headline }) => {
    try {
      const res = await authService.register({ name, email, password, role, headline });
      const createdUser = res.data.user;
      setUser(createdUser);
      toast.success(
        createdUser.role === 'instructor'
          ? 'Teacher account created! Welcome to Instructor Studio.'
          : 'Account created! Check your email to verify your address.'
      );
      navigate(createdUser.role === 'instructor' ? '/instructor' : '/student', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <Card className="w-full">
        <CardHeader>
          <h1 className="text-2xl font-bold text-[#111827]">Create your Learnify account</h1>
          <p className="mt-1 text-sm text-[#4B5563]">
            Join as a Student to learn or as a Teacher to publish courses
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">Account Type</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setValue('role', 'student')}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                    selectedRole === 'student'
                      ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]'
                      : 'border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F9FAFB]'
                  }`}
                >
                  <BookOpen className="h-4 w-4" /> Student
                </button>
                <button
                  type="button"
                  onClick={() => setValue('role', 'instructor')}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                    selectedRole === 'instructor'
                      ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]'
                      : 'border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F9FAFB]'
                  }`}
                >
                  <GraduationCap className="h-4 w-4" /> Teacher
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">Full Name</label>
              <Input placeholder="Aarav Sharma" error={errors.name} {...register('name')} />
              {errors.name && <p className="mt-1 text-xs text-[#DC2626]">{errors.name.message}</p>}
            </div>

            {selectedRole === 'instructor' && (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#111827]">
                  Teaching Headline (optional)
                </label>
                <Input
                  placeholder="e.g., Full-Stack Developer & Educator"
                  error={errors.headline}
                  {...register('headline')}
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">Email</label>
              <Input type="email" placeholder="you@example.com" error={errors.email} {...register('email')} />
              {errors.email && <p className="mt-1 text-xs text-[#DC2626]">{errors.email.message}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">Password</label>
              <Input type="password" placeholder="At least 8 characters" error={errors.password} {...register('password')} />
              {errors.password && <p className="mt-1 text-xs text-[#DC2626]">{errors.password.message}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">Confirm Password</label>
              <Input
                type="password"
                placeholder="Re-enter password"
                error={errors.confirmPassword}
                {...register('confirmPassword')}
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.confirmPassword.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              {selectedRole === 'instructor' ? 'Create Teacher Account' : 'Create Student Account'}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-[#4B5563]">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-[#2563EB] hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
