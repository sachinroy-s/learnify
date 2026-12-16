import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import {
  CheckoutView,
  createPaymentTimeoutController,
  RAZORPAY_LOAD_TIMEOUT_MS,
  RAZORPAY_TIMEOUT_MESSAGE,
} from './CheckoutPage.jsx';

const sampleCourse = {
  _id: 'course_1',
  slug: 'mern-stack',
  title: 'MERN Stack',
  instructor: { name: 'Learnify Library' },
  price: 999,
  effectivePrice: 499,
  thumbnail: { url: '/thumbnails/demo-mern-stack.svg' },
};

describe('CheckoutView (Razorpay Checkout)', () => {
  it('renders order summary with crossed-out original price, test hint, and Pay securely disabled until terms are ticked', () => {
    const htmlUnchecked = renderToStaticMarkup(
      <MemoryRouter>
        <CheckoutView course={sampleCourse} termsAccepted={false} status="idle" />
      </MemoryRouter>
    );

    expect(htmlUnchecked).toContain('MERN Stack');
    expect(htmlUnchecked).toContain('Learnify Library');
    expect(htmlUnchecked).toContain('499');
    expect(htmlUnchecked).toContain('999');
    expect(htmlUnchecked).toContain('Test mode: no real money is charged');
    expect(htmlUnchecked).toContain('success@razorpay');
    expect(htmlUnchecked).toContain('failure@razorpay');
    expect(htmlUnchecked).toContain('Pay securely');
    expect(htmlUnchecked).toMatch(/disabled=""[^>]*>Pay securely/);

    const htmlChecked = renderToStaticMarkup(
      <MemoryRouter>
        <CheckoutView course={sampleCourse} termsAccepted={true} status="idle" />
      </MemoryRouter>
    );
    expect(htmlChecked).not.toMatch(/disabled=""[^>]*>Pay securely/);
  });

  it('keeps Cancel enabled while paying and renders the failed state with Try again', () => {
    const payingHtml = renderToStaticMarkup(
      <MemoryRouter>
        <CheckoutView course={sampleCourse} termsAccepted={true} status="paying" />
      </MemoryRouter>
    );
    expect(payingHtml).toContain('Processing payment...');
    expect(payingHtml).not.toMatch(/disabled=""[^>]*>Cancel/);

    const onPay = vi.fn();
    const failedHtml = renderToStaticMarkup(
      <MemoryRouter>
        <CheckoutView
          course={sampleCourse}
          termsAccepted={true}
          status="failed"
          failureReason={RAZORPAY_TIMEOUT_MESSAGE}
          onPay={onPay}
        />
      </MemoryRouter>
    );

    expect(failedHtml).toContain('Payment could not be completed');
    expect(failedHtml).toContain(RAZORPAY_TIMEOUT_MESSAGE);
    expect(failedHtml).toContain('Try again');

    const enrolledHtml = renderToStaticMarkup(
      <MemoryRouter>
        <CheckoutView course={sampleCourse} alreadyEnrolled={true} />
      </MemoryRouter>
    );
    expect(enrolledHtml).toContain('Go to course');
    expect(enrolledHtml).toContain('/learn/course_1');

    const successHtml = renderToStaticMarkup(
      <MemoryRouter>
        <CheckoutView course={sampleCourse} status="success" />
      </MemoryRouter>
    );
    expect(successHtml).toContain('Start learning');
    expect(successHtml).toContain('/student/payments');
  });

  it('triggers timeout after 25 seconds when Razorpay does not become ready, and cancels cleanly when cleared', () => {
    vi.useFakeTimers();
    try {
      expect(RAZORPAY_LOAD_TIMEOUT_MS).toBe(25000);

      const onTimeout = vi.fn();
      const ctrl = createPaymentTimeoutController({ onTimeout });

      vi.advanceTimersByTime(24999);
      expect(onTimeout).not.toHaveBeenCalled();
      expect(ctrl.isSettled()).toBe(false);

      vi.advanceTimersByTime(1);
      expect(onTimeout).toHaveBeenCalledTimes(1);
      expect(ctrl.isSettled()).toBe(true);

      const onTimeoutCleared = vi.fn();
      const ctrl2 = createPaymentTimeoutController({ onTimeout: onTimeoutCleared });
      vi.advanceTimersByTime(5000);
      ctrl2.clear();
      vi.advanceTimersByTime(25000);
      expect(onTimeoutCleared).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
