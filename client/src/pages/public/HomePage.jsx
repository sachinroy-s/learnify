import { ArrowRight, BookOpen, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export function HomePage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="max-w-3xl space-y-6">
        <Badge variant="primary">Learnify Online Learning Marketplace</Badge>
        <h1 className="text-4xl font-bold tracking-tight text-[#111827] sm:text-5xl">
          Master real-world engineering & creative skills with structured courses.
        </h1>
        <p className="text-lg leading-relaxed text-[#4B5563]">
          Discover vetted courses taught by practitioners, track lesson-by-lesson progress, and earn
          verified certificates at your own pace.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link to="/explore">
            <Button size="lg">
              Explore Courses
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link to="/register">
            <Button variant="outline" size="lg">
              Create Free Account
            </Button>
          </Link>
        </div>
      </div>

      <div className="mt-16 grid gap-6 sm:grid-cols-3">
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-6 shadow-xs">
          <BookOpen className="h-6 w-6 text-[#2563EB]" />
          <h3 className="mt-4 text-base font-semibold text-[#111827]">Structured Curriculums</h3>
          <p className="mt-1 text-sm text-[#4B5563]">
            Organized sections, video lessons, and downloadable resources built for retention.
          </p>
        </div>
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-6 shadow-xs">
          <CheckCircle2 className="h-6 w-6 text-[#0D9488]" />
          <h3 className="mt-4 text-base font-semibold text-[#111827]">Verified Progress</h3>
          <p className="mt-1 text-sm text-[#4B5563]">
            Resume right where you left off and unlock shareable completion certificates.
          </p>
        </div>
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-6 shadow-xs">
          <ShieldCheck className="h-6 w-6 text-[#2563EB]" />
          <h3 className="mt-4 text-base font-semibold text-[#111827]">Curated Instructors</h3>
          <p className="mt-1 text-sm text-[#4B5563]">
            Every instructor and course is reviewed for quality before publishing.
          </p>
        </div>
      </div>
    </section>
  );
}
