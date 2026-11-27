export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-[#111827]">About Learnify</h1>
      <p className="text-base leading-relaxed text-[#4B5563]">
        Learnify is an online learning marketplace built to connect ambitious learners with vetted
        instructors. Our mission is to make high-signal, structured education accessible without
        clutter or distractions.
      </p>
      <div className="grid gap-6 pt-4 sm:grid-cols-2">
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-6">
          <h2 className="text-lg font-semibold text-[#111827]">For Students</h2>
          <p className="mt-2 text-sm text-[#4B5563]">
            Discover curated courses, track lesson-by-lesson completion, resume playback where you
            left off, and earn verifiable certificates.
          </p>
        </div>
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-6">
          <h2 className="text-lg font-semibold text-[#111827]">For Instructors</h2>
          <p className="mt-2 text-sm text-[#4B5563]">
            Publish structured curriculums with video lessons and downloadable resources while
            tracking student engagement and earnings.
          </p>
        </div>
      </div>
    </div>
  );
}
