import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Award, BookOpen, CheckCircle2, Search, ShieldCheck, Users } from 'lucide-react';
import { marketplaceService } from '@/services/marketplace.service';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { CourseCard } from '@/components/courses/CourseCard';
import { CourseCardSkeleton } from '@/components/common/LoadingSkeleton';
import { EmptyState } from '@/components/common/EmptyState';

const TESTIMONIALS = [
  {
    name: 'Ananya Verma',
    role: 'Full-Stack Developer',
    quote: 'The structured curriculum and real-world projects helped me transition into a senior engineering role.',
  },
  {
    name: 'Rohan Kulkarni',
    role: 'Product Designer',
    quote: 'Clean video player, resume-from-position, and zero clutter. Easily my favorite learning platform.',
  },
  {
    name: 'Meera Nair',
    role: 'Data Analyst',
    quote: 'Every course feels vetted and practical. The completion certificates helped showcase my skills.',
  },
];

export function HomePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['marketplace', 'featured'],
    queryFn: marketplaceService.getFeatured,
  });

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };

  const categories = data?.categories || [];
  const featuredCourses = data?.featuredCourses || [];
  const trendingCourses = data?.trendingCourses || [];
  const instructors = data?.instructors || [];

  return (
    <div className="space-y-20 pb-20">
      <section className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-3xl space-y-6">
            <Badge variant="primary">Learnify Online Learning Marketplace</Badge>
            <h1 className="text-4xl font-bold tracking-tight text-[#111827] sm:text-5xl">
              Master practical skills from vetted industry practitioners.
            </h1>
            <p className="text-lg leading-relaxed text-[#4B5563]">
              Explore structured video courses across software engineering, design, and business.
              Learn at your own pace and earn verified certificates.
            </p>

            <form onSubmit={handleSearch} className="flex max-w-xl flex-col gap-3 pt-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="What do you want to learn today?"
                  className="h-11 w-full rounded-md border border-[#E5E7EB] bg-[#FAFAFB] pl-10 pr-4 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
              <Button type="submit" size="lg">
                Search Courses
              </Button>
            </form>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[#111827]">Popular Categories</h2>
            <p className="mt-1 text-sm text-[#4B5563]">Browse curated learning tracks by domain</p>
          </div>
          <Link to="/categories" className="text-sm font-medium text-[#2563EB] hover:underline">
            All categories
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {categories.length > 0 ? (
            categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/explore?category=${cat.slug}`}
                className="rounded-lg border border-[#E5E7EB] bg-white p-4 shadow-xs transition hover:border-[#2563EB]"
              >
                <BookOpen className="h-5 w-5 text-[#2563EB]" />
                <h3 className="mt-3 text-sm font-semibold text-[#111827]">{cat.name}</h3>
                <p className="mt-1 line-clamp-1 text-xs text-[#6B7280]">
                  {cat.description || 'Explore courses'}
                </p>
              </Link>
            ))
          ) : (
            <div className="col-span-full">
              <EmptyState
                title="Categories coming soon"
                description="Administrators can add course categories from the Admin console."
              />
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[#111827]">
              {featuredCourses.length > 0 ? 'Featured Courses' : 'Trending Courses'}
            </h2>
            <p className="mt-1 text-sm text-[#4B5563]">Top-rated courses loved by students</p>
          </div>
          <Link to="/explore" className="inline-flex items-center gap-1 text-sm font-medium text-[#2563EB] hover:underline">
            Explore all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <CourseCardSkeleton key={i} />)
          ) : (featuredCourses.length > 0 ? featuredCourses : trendingCourses).length > 0 ? (
            (featuredCourses.length > 0 ? featuredCourses : trendingCourses).map((course) => (
              <CourseCard key={course._id} course={course} />
            ))
          ) : (
            <div className="col-span-full">
              <EmptyState
                title="No published courses yet"
                description="Once instructors publish courses and admins approve them, they will appear here."
                actionLabel="Explore Catalog"
                onAction={() => navigate('/explore')}
              />
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-[#111827]">Why Learn on Learnify</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-3">
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-6 shadow-xs">
            <ShieldCheck className="h-6 w-6 text-[#2563EB]" />
            <h3 className="mt-4 text-base font-semibold text-[#111827]">Quality-Reviewed Courses</h3>
            <p className="mt-1 text-sm text-[#4B5563]">
              Every instructor and course goes through a moderation workflow before publishing.
            </p>
          </div>
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-6 shadow-xs">
            <CheckCircle2 className="h-6 w-6 text-[#0D9488]" />
            <h3 className="mt-4 text-base font-semibold text-[#111827]">Seamless Video Learning</h3>
            <p className="mt-1 text-sm text-[#4B5563]">
              Resume from your last watched timestamp, download resources, and track completion.
            </p>
          </div>
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-6 shadow-xs">
            <Award className="h-6 w-6 text-[#2563EB]" />
            <h3 className="mt-4 text-base font-semibold text-[#111827]">Verified Certificates</h3>
            <p className="mt-1 text-sm text-[#4B5563]">
              Earn unique, verifiable certificates upon completing 100% of your enrolled course.
            </p>
          </div>
        </div>
      </section>

      {instructors.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-[#111827]">Top Instructors</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {instructors.map((inst) => (
              <Link
                key={inst._id}
                to={`/instructors/${inst._id}`}
                className="rounded-lg border border-[#E5E7EB] bg-white p-5 shadow-xs transition hover:border-[#2563EB]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EFF6FF] font-semibold text-[#2563EB]">
                    {inst.name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#111827]">{inst.name}</h3>
                    <p className="line-clamp-1 text-xs text-[#4B5563]">
                      {inst.headline || 'Learnify Instructor'}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-[#111827]">What Students Say</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-3">
          {TESTIMONIALS.map((item) => (
            <div key={item.name} className="rounded-lg border border-[#E5E7EB] bg-white p-6 shadow-xs">
              <p className="text-sm leading-relaxed text-[#4B5563]">&ldquo;{item.quote}&rdquo;</p>
              <div className="mt-4 border-t border-[#F3F4F6] pt-3">
                <p className="text-sm font-semibold text-[#111827]">{item.name}</p>
                <p className="text-xs text-[#6B7280]">{item.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-[#E5E7EB] bg-white p-8 shadow-xs md:flex-row md:items-center">
          <div className="max-w-xl space-y-2">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-[#2563EB]">
              <Users className="h-4 w-4" /> Teach on Learnify
            </div>
            <h2 className="text-2xl font-bold text-[#111827]">Share your expertise with learners worldwide</h2>
            <p className="text-sm text-[#4B5563]">
              Build structured courses with our curriculum builder, reach motivated students, and track your earnings.
            </p>
          </div>
          <Link to="/register">
            <Button size="lg">Get Started Today</Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
