import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  FolderOpen,
  PlayCircle,
  Search,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import { marketplaceService } from '@/services/marketplace.service';
import { useAuth } from '@/features/auth/AuthContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { CourseCard } from '@/components/courses/CourseCard';
import { CourseCardSkeleton } from '@/components/common/LoadingSkeleton';
import { EmptyState } from '@/components/common/EmptyState';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Browse',
    description: 'Search curated courses by category, difficulty, or keyword.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Enroll',
    description: 'Join any published course for free with one click.',
    icon: CheckCircle2,
  },
  {
    step: '03',
    title: 'Learn',
    description: 'Watch structured video lessons and read lesson notes at your pace.',
    icon: PlayCircle,
  },
  {
    step: '04',
    title: 'Track progress',
    description: 'Mark lessons complete, resume where you left off, and review courses.',
    icon: TrendingUp,
  },
];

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
    quote: 'Every course feels vetted and practical. The completion tracking kept me consistent.',
  },
];

export function HomePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['marketplace', 'featured'],
    queryFn: marketplaceService.getFeatured,
  });

  const { data: publicStats } = useQuery({
    queryKey: ['marketplace', 'public-stats'],
    queryFn: marketplaceService.getPublicStats,
  });

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };

  const categories = data?.categories || [];
  const trendingCourses = data?.trendingCourses || [];
  const instructors = data?.instructors || [];
  const canShowBecomeTeacherCta = user?.role !== 'teacher' && user?.role !== 'admin';

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="space-y-6 lg:col-span-7">
            <Badge variant="primary">Learnify Online Learning Marketplace</Badge>
            <h1 className="text-4xl font-bold tracking-tight text-[#111827] sm:text-5xl">
              Learn practical skills from free and demo video courses.
            </h1>
            <p className="text-lg leading-relaxed text-[#4B5563]">
              Explore structured courses in web development, data science and design. Learn at your
              own pace and track your progress.
            </p>

            <form onSubmit={handleSearch} className="flex max-w-xl flex-col gap-3 pt-1 sm:flex-row">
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

            <div className="flex flex-wrap gap-3 pt-1">
              <Link to="/explore">
                <Button variant="outline" size="lg">
                  Explore Courses <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              {!user && (
                <Link to="/register?role=teacher">
                  <Button variant="secondary" size="lg">
                    Become a Teacher
                  </Button>
                </Link>
              )}
              {user?.role === 'teacher' && (
                <Link to="/teacher/dashboard">
                  <Button variant="secondary" size="lg">
                    Go to my dashboard
                  </Button>
                </Link>
              )}
              {user?.role === 'admin' && (
                <Link to="/admin/dashboard">
                  <Button variant="secondary" size="lg">
                    Go to admin panel
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {/* Hero Right Stats Card */}
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFB] p-6 shadow-xs">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                    Platform Snapshot
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold text-[#111827]">Start learning today</h2>
                </div>
                <Badge variant="accent">Free</Badge>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-4">
                <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 text-center">
                  <BookOpen className="mx-auto h-5 w-5 text-[#2563EB]" />
                  <p className="mt-2 font-mono text-2xl font-bold text-[#111827]">
                    {publicStats?.totalPublishedCourses ?? '—'}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4B5563]">Courses</p>
                </div>

                <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 text-center">
                  <FolderOpen className="mx-auto h-5 w-5 text-[#2563EB]" />
                  <p className="mt-2 font-mono text-2xl font-bold text-[#111827]">
                    {publicStats?.totalCategories ?? '—'}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4B5563]">Categories</p>
                </div>

                <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 text-center">
                  <Users className="mx-auto h-5 w-5 text-[#0D9488]" />
                  <p className="mt-2 font-mono text-2xl font-bold text-[#111827]">
                    {publicStats?.totalLearners ?? '—'}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4B5563]">Learners</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Categories */}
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

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.length > 0 ? (
            categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/explore?category=${cat.slug}`}
                className="w-full rounded-lg border border-[#E5E7EB] bg-white p-5 shadow-xs transition hover:border-[#2563EB]"
              >
                <BookOpen className="h-5 w-5 text-[#2563EB]" />
                <h3 className="mt-3 text-base font-semibold text-[#111827]">{cat.name}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-[#6B7280]">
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

      {/* Trending Courses */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[#111827]">Trending Courses</h2>
            <p className="mt-1 text-sm text-[#4B5563]">Published courses sorted by enrollments and recency</p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#2563EB] hover:underline"
          >
            Explore all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <CourseCardSkeleton key={i} />)
          ) : isError ? (
            <div className="col-span-full">
              <EmptyState
                title="Unable to load trending courses"
                description="Please try again in a moment."
                actionLabel="Retry"
                onAction={() => refetch()}
              />
            </div>
          ) : trendingCourses.length > 0 ? (
            trendingCourses.map((course) => <CourseCard key={course._id} course={course} />)
          ) : (
            <div className="col-span-full">
              <EmptyState
                title="No courses yet. Check back soon!"
                description="Published courses will appear here once teachers submit and admins approve them."
                actionLabel="Explore Catalog"
                onAction={() => navigate('/explore')}
              />
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div>
          <h2 className="text-2xl font-bold text-[#111827]">How it works</h2>
          <p className="mt-1 text-sm text-[#4B5563]">Start learning in four simple steps</p>
        </div>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="rounded-lg border border-[#E5E7EB] bg-white p-6 shadow-xs">
                <div className="flex items-center justify-between">
                  <Icon className="h-5 w-5 text-[#2563EB]" />
                  <span className="font-mono text-xs font-semibold text-[#6B7280]">{item.step}</span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#111827]">{item.title}</h3>
                <p className="mt-1 text-sm text-[#4B5563]">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Benefits of Learnify */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-[#111827]">Why Learn on Learnify</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-3">
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-6 shadow-xs">
            <ShieldCheck className="h-6 w-6 text-[#2563EB]" />
            <h3 className="mt-4 text-base font-semibold text-[#111827]">Quality-Reviewed Courses</h3>
            <p className="mt-1 text-sm text-[#4B5563]">
              Every course goes through an admin review workflow before publishing.
            </p>
          </div>
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-6 shadow-xs">
            <CheckCircle2 className="h-6 w-6 text-[#0D9488]" />
            <h3 className="mt-4 text-base font-semibold text-[#111827]">Seamless Video Learning</h3>
            <p className="mt-1 text-sm text-[#4B5563]">
              Resume from your last watched timestamp, read lesson notes, and track completion.
            </p>
          </div>
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-6 shadow-xs">
            <Award className="h-6 w-6 text-[#2563EB]" />
            <h3 className="mt-4 text-base font-semibold text-[#111827]">Progress Tracking</h3>
            <p className="mt-1 text-sm text-[#4B5563]">
              Track completed lessons and course progress percentage from your learning hub.
            </p>
          </div>
        </div>
      </section>

      {/* Top Instructors */}
      {instructors.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-[#111827]">Top Teachers</h2>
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
                      {inst.headline || 'Learnify Teacher'}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Testimonials */}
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

      {/* Bottom CTA (hidden for teacher or admin) */}
      {canShowBecomeTeacherCta && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-[#E5E7EB] bg-white p-8 shadow-xs md:flex-row md:items-center">
            <div className="max-w-xl space-y-2">
              <div className="inline-flex items-center gap-2 text-sm font-medium text-[#2563EB]">
                <Users className="h-4 w-4" /> Teach on Learnify
              </div>
              <h2 className="text-2xl font-bold text-[#111827]">
                Want to share your knowledge? Become a teacher
              </h2>
              <p className="text-sm text-[#4B5563]">
                Create structured courses with sections and video lessons, and reach motivated students.
              </p>
            </div>
            <Link to="/register?role=teacher">
              <Button size="lg">Become a Teacher</Button>
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
