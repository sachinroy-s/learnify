import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/AuthContext';
import { studentService } from '@/services/student.service';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: {
      name: user?.name || '',
      headline: user?.headline || '',
      bio: user?.bio || '',
    },
  });

  const onSubmit = async (values) => {
    try {
      const updated = await studentService.updateProfile(values);
      setUser(updated);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update profile');
    }
  };

  return (
    <div className="max-w-2xl">
      <Card>
        <CardHeader>
          <h2 className="text-xl font-bold text-[#111827]">Account Profile</h2>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Full Name</label>
              <Input {...register('name', { required: true })} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Headline</label>
              <Input {...register('headline')} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Bio</label>
              <textarea
                rows={4}
                className="w-full rounded-md border border-[#E5E7EB] p-3 text-sm"
                {...register('bio')}
              />
            </div>
            <Button type="submit" isLoading={isSubmitting}>
              Save Profile
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
