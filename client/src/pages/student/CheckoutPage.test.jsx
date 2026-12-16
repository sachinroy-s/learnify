import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { CheckoutView } from './CheckoutPage.jsx';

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

  it('shows the failed state with reason and Try again button, and success/already-enrolled links', () => {
    const onPay = vi.fn();
    const failedHtml = renderToStaticMarkup(
      <MemoryRouter>
        <CheckoutView
          course={sampleCourse}
          termsAccepted={true}
          status="failed"
          failureReason="Payment window was closed before completing payment."
          onPay={onPay}
        />
      </MemoryRouter>
    );

    expect(failedHtml).toContain('Payment could not be completed');
    expect(failedHtml).toContain('Payment window was closed before completing payment.');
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
});
