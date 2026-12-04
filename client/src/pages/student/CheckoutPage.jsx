import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { marketplaceService } from '@/services/marketplace.service';
import { paymentService } from '@/services/payment.service';
import { formatINR } from '@/utils/formatters';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Skeleton } from '@/components/common/LoadingSkeleton';

export function CheckoutPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const {
    data: course,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['course', 'id', courseId],
    queryFn: () => marketplaceService.getCourseById(courseId),
    enabled: Boolean(courseId),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-xl space-y-4 px-4 py-12">
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (isError || !course) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#111827]">Course unavailable</h1>
        <p className="mt-2 text-sm text-[#4B5563]">
          {error?.response?.data?.message || 'This course could not be loaded for checkout.'}
        </p>
        <Link to="/explore" className="mt-4 inline-block">
          <Button>Browse Courses</Button>
        </Link>
      </div>
    );
  }

  const effectivePrice = course.effectivePrice ?? course.price;

  const handlePay = async () => {
    setErrorMessage('');
    setSubmitting(true);
    try {
      const checkoutData = await paymentService.startCheckout(course._id);
      await paymentService.confirmCheckout(checkoutData.paymentId);
      toast.success('Payment successful! You are now enrolled.');
      queryClient.invalidateQueries({ queryKey: ['enrollment', course._id] });
      queryClient.invalidateQueries({ queryKey: ['student', 'my-learning'] });
      navigate(`/learn/${course._id}`, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Unable to complete checkout';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <Card>
        <CardHeader>
          <h1 className="text-2xl font-bold text-[#111827]">Checkout</h1>
          <p className="mt-1 text-sm text-[#4B5563]">Review your course order before confirming.</p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-col gap-4 rounded-lg border border-[#E5E7EB] bg-[#FAFAFB] p-4 sm:flex-row sm:items-center">
            <div className="aspect-video w-full shrink-0 overflow-hidden rounded-md bg-[#F3F4F6] sm:w-40">
              {course.thumbnail?.url ? (
                <img
                  src={course.thumbnail.url}
                  alt={course.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-[#6B7280]">
                  <BookOpen className="h-6 w-6" />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold text-[#111827]">{course.title}</h2>
              {course.instructor?.name && (
                <p className="mt-1 text-xs text-[#4B5563]">By {course.instructor.name}</p>
              )}
              <p className="mt-2 font-mono text-xl font-bold text-[#111827]">
                {formatINR(effectivePrice)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] p-3.5 text-sm text-[#1E40AF]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Demo payments only. No real money is charged.</span>
          </div>

          {errorMessage && (
            <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-sm text-[#B91C1C]">
              {errorMessage}
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              size="lg"
              className="flex-1"
              isLoading={submitting}
              disabled={submitting || effectivePrice <= 0}
              onClick={handlePay}
            >
              Pay ₹{effectivePrice} (test mode)
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={submitting}
              onClick={() => navigate(`/courses/${course.slug}`)}
            >
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
