export function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-4 px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-[#111827]">Terms &amp; Conditions</h1>
      <p className="text-sm leading-relaxed text-[#4B5563]">
        By accessing Learnify, you agree to abide by our platform guidelines. Enrolled students receive a
        personal, non-transferable license to view purchased course content. Instructors retain ownership
        of their original educational materials while granting Learnify a license to host and deliver
        them to enrolled learners.
      </p>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-4 px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-[#111827]">Privacy Policy</h1>
      <p className="text-sm leading-relaxed text-[#4B5563]">
        Learnify collects only the information needed to authenticate your account, process course
        enrollments via Razorpay, and track your learning progress. Passwords are hashed using bcrypt,
        and authentication tokens are stored in HTTP-only cookies.
      </p>
    </div>
  );
}
