import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { instructorService } from '@/services/instructor.service';
import { useAuth } from '@/features/auth/AuthContext';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

const schema = z.object({
  headline: z.string().trim().min(5, 'Headline must be at least 5 characters'),
  bio: z.string().trim().min(20, 'Bio must be at least 20 characters'),
  expertiseText: z.string().trim().min(2, 'Enter at least one skill (comma-separated)'),
  experienceYears: z.coerce.number().min(0).max(60),
  portfolioUrl: z.string().trim().optional(),
});

export function ApplyInstructorPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: application, isLoading } = useQuery({
    queryKey: ['instructor', 'application-status'],
    queryFn: instructorService.getApplicationStatus,
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  if (user?.role === 'instructor' || user?.role === 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#111827]">You are already an approved instructor!</h1>
        <Link to="/instructor" className="mt-4 inline-block">
          <Button>Go to Instructor Dashboard</Button>
        </Link>
      </div>
    );
  }

  const onSubmit = async (values) => {
    try {
      const expertise = values.expertiseText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await instructorService.apply({
        headline: values.headline,
        bio: values.bio,
        expertise,
        experienceYears: values.experienceYears,
        portfolioUrl: values.portfolioUrl || '',
      });
      toast.success('Application submitted! An administrator will review it soon.');
      queryClient.invalidateQueries({ queryKey: ['instructor', 'application-status'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to submit application');
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <Card>
        <CardHeader>
          <h1 className="text-2xl font-bold text-[#111827]">Become a Learnify Instructor</h1>
          <p className="mt-1 text-sm text-[#4B5563]">
            Share your expertise with thousands of students and earn from your courses.
          </p>
        </CardHeader>
        <CardContent>
          {!isLoading && application && application.status === 'pending' ? (
            <div className="space-y-3 rounded-lg bg-[#FFFBEB] p-5">
              <Badge variant="warning">Pending Review</Badge>
              <p className="text-sm text-[#111827]">
                Your instructor application is currently under review by our administration team.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {application?.status === 'rejected' && (
                <div className="rounded-md bg-[#FEF2F2] p-3 text-sm text-[#B91C1C]">
                  Previous application was rejected: {application.rejectionReason || 'Please update your details.'}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#111827]">Professional Headline</label>
                <Input placeholder="Senior Full-Stack Engineer & Educator" error={errors.headline} {...register('headline')} />
                {errors.headline && <p className="mt-1 text-xs text-[#DC2626]">{errors.headline.message}</p>}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#111827]">Expertise (comma-separated)</label>
                <Input placeholder="React, Node.js, MongoDB, System Design" error={errors.expertiseText} {...register('expertiseText')} />
                {errors.expertiseText && <p className="mt-1 text-xs text-[#DC2626]">{errors.expertiseText.message}</p>}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#111827]">Years of Experience</label>
                <Input type="number" defaultValue={2} error={errors.experienceYears} {...register('experienceYears')} />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#111827]">Bio</label>
                <textarea
                  rows={4}
                  placeholder="Tell us about your teaching background and industry experience..."
                  className="w-full rounded-md border border-[#E5E7EB] bg-white p-3 text-sm"
                  {...register('bio')}
                />
                {errors.bio && <p className="mt-1 text-xs text-[#DC2626]">{errors.bio.message}</p>}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#111827]">Portfolio / LinkedIn URL (optional)</label>
                <Input placeholder="https://..." {...register('portfolioUrl')} />
              </div>

              <Button type="submit" className="w-full" isLoading={isSubmitting}>
                Submit Application
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
