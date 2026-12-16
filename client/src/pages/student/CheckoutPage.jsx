import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, CheckCircle2, Info, ShieldCheck, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { marketplaceService } from '@/services/marketplace.service';
import { loadRazorpayScript, paymentService } from '@/services/payment.service';
import { formatINR } from '@/utils/formatters';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Skeleton } from '@/components/common/LoadingSkeleton';

export const RAZORPAY_LOAD_TIMEOUT_MS = 25000;
export const RAZORPAY_TIMEOUT_MESSAGE =
  'The payment window did not load. Check your internet, turn off ad blockers and try again.';

export function createPaymentTimeoutController({
  onTimeout,
  timeoutMs = RAZORPAY_LOAD_TIMEOUT_MS,
}) {
  let settled = false;
  const timerId = setTimeout(() => {
    if (settled) return;
    settled = true;
    onTimeout();
  }, timeoutMs);

  return {
    isSettled: () => settled,
    clear: () => {
      settled = true;
      clearTimeout(timerId);
    },
  };
}

export function CheckoutView({
  course,
  termsAccepted = false,
  onToggleTerms,
  status = 'idle',
  failureReason = '',
  alreadyEnrolled = false,
  onPay,
  onCancel,
}) {
  const effectivePrice = course.effectivePrice ?? course.price;
  const hasDiscount = typeof course.price === 'number' && effectivePrice < course.price;

  if (status === 'success') {
    return (
      <Card>
        <CardContent className="space-y-5 py-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal-50 text-[#0D9488]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#111827]">Payment successful!</h1>
            <p className="mt-1.5 text-sm text-[#4B5563]">
              You are now enrolled in <strong className="text-[#111827]">{course.title}</strong>
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-[#2563EB]">
              {formatINR(effectivePrice)}
            </p>
          </div>
          <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
            <Link to={`/learn/${course._id}`}>
              <Button size="lg">Start learning</Button>
            </Link>
            <Link to="/student/payments">
              <Button variant="outline" size="lg">
                View Payments
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <h1 className="text-2xl font-bold text-[#111827]">Checkout</h1>
        <p className="mt-1 text-sm text-[#4B5563]">Review your course order before paying.</p>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Order Summary */}
        <div className="flex flex-col gap-4 rounded-lg border border-[#E5E7EB] bg-[#FAFAFB] p-4 sm:flex-row sm:items-center">
          <div className="aspect-video w-full shrink-0 overflow-hidden rounded-md bg-[#EFF6FF] sm:w-40">
            {course.thumbnail?.url ? (
              <img
                src={course.thumbnail.url}
                alt={course.thumbnailAlt || course.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-[#2563EB]">
                <BookOpen className="h-6 w-6" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold text-[#111827]">{course.title}</h2>
            {course.instructor?.name && (
              <p className="mt-1 text-xs text-[#4B5563]">By {course.instructor.name}</p>
            )}
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-xl font-bold text-[#111827]">
                {formatINR(effectivePrice)}
              </span>
              {hasDiscount && (
                <span className="font-mono text-sm text-[#6B7280] line-through">
                  {formatINR(course.price)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Test Mode & UPI Hint */}
        <div className="space-y-2 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] p-3.5 text-sm text-[#1E40AF]">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="font-medium">Test mode: no real money is charged</span>
          </div>
          <div className="flex items-start gap-2.5 text-xs text-[#1D4ED8]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              In the Razorpay window choose <strong>UPI</strong> and enter{' '}
              <code className="rounded bg-white/80 px-1 py-0.5 font-mono">success@razorpay</code> to
              pass, or{' '}
              <code className="rounded bg-white/80 px-1 py-0.5 font-mono">failure@razorpay</code> to
              fail.
            </span>
          </div>
        </div>

        {/* Already Enrolled (409) */}
        {alreadyEnrolled && (
          <div className="flex flex-col gap-2 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] p-3.5 text-sm text-[#1E3A8A] sm:flex-row sm:items-center sm:justify-between">
            <span>You are already enrolled in this course.</span>
            <Link to={`/learn/${course._id}`}>
              <Button size="sm">Go to course</Button>
            </Link>
          </div>
        )}

        {/* Failed State */}
        {status === 'failed' && failureReason && (
          <div className="space-y-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-sm text-[#B91C1C]">
            <div className="flex items-start gap-2">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Payment could not be completed</p>
                <p className="mt-0.5 text-xs">{failureReason}</p>
              </div>
            </div>
          </div>
        )}

        {/* Terms Checkbox */}
        <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#4B5563]">
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => onToggleTerms?.(e.target.checked)}
            disabled={status === 'paying'}
            className="mt-0.5 h-4 w-4 rounded border-[#D1D5DB] text-[#2563EB] focus:ring-[#2563EB]"
          />
          <span>
            I agree to the{' '}
            <Link to="/terms" className="font-medium text-[#2563EB] hover:underline">
              Terms &amp; Conditions
            </Link>{' '}
            and understand this is a test-mode checkout.
          </span>
        </label>

        {/* Actions */}
        <div className="flex flex-col gap-3 sm:flex-row">
          {status === 'failed' ? (
            <Button
              type="button"
              size="lg"
              className="flex-1"
              disabled={!termsAccepted || effectivePrice <= 0}
              onClick={onPay}
            >
              Try again
            </Button>
          ) : (
            <Button
              type="button"
              size="lg"
              className="flex-1"
              isLoading={status === 'paying'}
              disabled={!termsAccepted || status === 'paying' || effectivePrice <= 0}
              onClick={onPay}
            >
              {status === 'paying' ? 'Processing payment...' : 'Pay securely'}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onCancel}
          >
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function CheckoutPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const inFlightRef = useRef(false);
  const rzpRef = useRef(null);
  const timeoutCtrlRef = useRef(null);
  const manualCloseRef = useRef(false);

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | paying | success | failed
  const [failureReason, setFailureReason] = useState('');
  const [alreadyEnrolled, setAlreadyEnrolled] = useState(false);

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

  const closeActiveCheckout = useCallback(() => {
    timeoutCtrlRef.current?.clear();
    timeoutCtrlRef.current = null;
    if (rzpRef.current && typeof rzpRef.current.close === 'function') {
      manualCloseRef.current = true;
      try {
        rzpRef.current.close();
      } catch {
        // Ignore close errors
      }
    }
    rzpRef.current = null;
  }, []);

  const resetCheckoutState = useCallback(() => {
    closeActiveCheckout();
    inFlightRef.current = false;
    setStatus('idle');
    setFailureReason('');
  }, [closeActiveCheckout]);

  useEffect(() => {
    if (status !== 'paying') return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        resetCheckoutState();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, resetCheckoutState]);

  useEffect(() => () => closeActiveCheckout(), [closeActiveCheckout]);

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

  const markSuccess = () => {
    timeoutCtrlRef.current?.clear();
    timeoutCtrlRef.current = null;
    rzpRef.current = null;
    inFlightRef.current = false;
    setStatus('success');
    setFailureReason('');
    toast.success('Payment successful! You are now enrolled.');
    queryClient.invalidateQueries({ queryKey: ['enrollment', course._id] });
    queryClient.invalidateQueries({ queryKey: ['student', 'my-learning'] });
    queryClient.invalidateQueries({ queryKey: ['student', 'payments'] });
  };

  const markFailed = (reason) => {
    closeActiveCheckout();
    inFlightRef.current = false;
    setStatus('failed');
    setFailureReason(reason || 'Payment was not completed. Please try again.');
  };

  const handlePay = async () => {
    if (!termsAccepted || inFlightRef.current) return;
    inFlightRef.current = true;
    manualCloseRef.current = false;
    setStatus('paying');
    setFailureReason('');
    setAlreadyEnrolled(false);

    try {
      const order = await paymentService.createRazorpayOrder(course._id);

      // Fallback when backend PAYMENT_PROVIDER=mock
      if (order.provider === 'mock') {
        await paymentService.confirmCheckout(order.paymentId);
        markSuccess();
        return;
      }

      const timeoutCtrl = createPaymentTimeoutController({
        onTimeout: () => {
          markFailed(RAZORPAY_TIMEOUT_MESSAGE);
        },
      });
      timeoutCtrlRef.current = timeoutCtrl;

      const loaded = await loadRazorpayScript();
      if (timeoutCtrl.isSettled()) return;

      if (!loaded || !window.Razorpay) {
        markFailed(RAZORPAY_TIMEOUT_MESSAGE);
        return;
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency || 'INR',
        name: 'Learnify',
        description: course.title,
        order_id: order.orderId,
        theme: { color: '#2563EB' },
        handler: async (response) => {
          timeoutCtrl.clear();
          try {
            await paymentService.verifyRazorpayPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            markSuccess();
          } catch (verifyErr) {
            const msg =
              verifyErr.response?.data?.message ||
              'Payment verification failed. Please try again.';
            console.error('Razorpay verify failed:', {
              status: verifyErr.response?.status,
              message: msg,
            });
            markFailed(msg);
          }
        },
        modal: {
          ondismiss: () => {
            if (manualCloseRef.current) {
              manualCloseRef.current = false;
              return;
            }
            markFailed('Payment window was closed before completing payment.');
          },
        },
      });

      rzpRef.current = rzp;

      if (typeof rzp.on === 'function') {
        rzp.on('ready', () => {
          timeoutCtrl.clear();
        });
        rzp.on('payment.failed', (resp) => {
          timeoutCtrl.clear();
          markFailed(resp?.error?.description || 'Payment failed in Razorpay test checkout.');
        });
      }

      rzp.open();
    } catch (err) {
      timeoutCtrlRef.current?.clear();
      inFlightRef.current = false;
      const errStatus = err.response?.status;
      const errMsg = err.response?.data?.message || err.message || 'Unable to start payment';
      console.error('Razorpay order failed:', { status: errStatus, message: errMsg });

      if (errStatus === 409 || err.response?.data?.code === 'ALREADY_ENROLLED') {
        setStatus('idle');
        setAlreadyEnrolled(true);
        return;
      }
      markFailed(errMsg);
      toast.error(errMsg);
    }
  };

  const handleCancel = () => {
    if (status === 'paying') {
      resetCheckoutState();
      return;
    }
    navigate(`/courses/${course.slug}`);
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <CheckoutView
        course={course}
        termsAccepted={termsAccepted}
        onToggleTerms={setTermsAccepted}
        status={status}
        failureReason={failureReason}
        alreadyEnrolled={alreadyEnrolled}
        onPay={handlePay}
        onCancel={handleCancel}
      />
    </div>
  );
}
