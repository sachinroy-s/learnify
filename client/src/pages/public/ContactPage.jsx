import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { marketplaceService } from '@/services/marketplace.service';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required'),
  email: z.string().email('Valid email is required'),
  subject: z.string().trim().min(3, 'Subject is required'),
  message: z.string().trim().min(10, 'Message must be at least 10 characters'),
});

export function ContactPage() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(contactSchema) });

  const onSubmit = async (values) => {
    try {
      await marketplaceService.submitContact(values);
      toast.success('Message sent! Our team will respond shortly.');
      reset();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to send message');
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <h1 className="text-2xl font-bold text-[#111827]">Contact Learnify</h1>
          <p className="mt-1 text-sm text-[#4B5563]">
            Have a question about courses, instructor applications, or payments? Send us a message.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">Name</label>
              <Input error={errors.name} {...register('name')} />
              {errors.name && <p className="mt-1 text-xs text-[#DC2626]">{errors.name.message}</p>}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">Email</label>
              <Input type="email" error={errors.email} {...register('email')} />
              {errors.email && <p className="mt-1 text-xs text-[#DC2626]">{errors.email.message}</p>}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">Subject</label>
              <Input error={errors.subject} {...register('subject')} />
              {errors.subject && <p className="mt-1 text-xs text-[#DC2626]">{errors.subject.message}</p>}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">Message</label>
              <textarea
                rows={4}
                className="w-full rounded-md border border-[#E5E7EB] bg-white p-3 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none"
                {...register('message')}
              />
              {errors.message && <p className="mt-1 text-xs text-[#DC2626]">{errors.message.message}</p>}
            </div>
            <Button type="submit" isLoading={isSubmitting}>
              Send Message
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
