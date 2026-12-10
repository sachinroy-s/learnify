import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Award, CheckCircle2, XCircle } from 'lucide-react';
import { studentService } from '@/services/student.service';
import { formatDuration } from '@/utils/formatters';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/common/LoadingSkeleton';

function getAttribution(course) {
  if (!course) return 'Learnify Platform';
  if (course.isExternal && course.sourceChannelName) {
    return `Course content by ${course.sourceChannelName}`;
  }
  if (course.instructor?.name) {
    return `Instructor: ${course.instructor.name}`;
  }
  return 'Learnify Platform';
}

export function CertificateVerifyPage() {
  const { certificateNumber } = useParams();

  const { data: certificate, isLoading, isError } = useQuery({
    queryKey: ['certificates', 'verify', certificateNumber],
    queryFn: () => studentService.verifyCertificate(certificateNumber),
    enabled: Boolean(certificateNumber),
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (isError || !certificate) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-8 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#DC2626]">
            <XCircle className="h-7 w-7" />
          </div>
          <Badge variant="danger" className="mt-4">
            Not Valid
          </Badge>
          <h1 className="mt-3 text-2xl font-bold text-[#111827]">Certificate Not Found</h1>
          <p className="mt-2 text-sm text-[#4B5563]">
            No certificate matches <span className="font-mono font-semibold">{certificateNumber}</span>.
            Please check the certificate ID and try again.
          </p>
          <div className="mt-6">
            <Link to="/explore">
              <Button variant="outline">Explore Courses</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="mb-6 flex items-center justify-center gap-2">
        <CheckCircle2 className="h-5 w-5 text-[#0D9488]" />
        <Badge variant="success">Valid Certificate</Badge>
      </div>

      <div className="rounded-xl border-2 border-[#2563EB] bg-white p-2.5 shadow-md">
        <div className="rounded-lg border border-[#BFDBFE] px-6 py-10 text-center sm:px-10">
          <div className="mb-3 inline-flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#2563EB] text-sm font-bold text-white">
              L
            </span>
            <span className="text-xl font-bold text-[#2563EB]">Learnify</span>
          </div>

          <div className="mt-1 flex items-center justify-center gap-2 text-[#111827]">
            <Award className="h-6 w-6 text-[#2563EB]" />
            <h1 className="text-2xl font-bold sm:text-3xl">Certificate of Completion</h1>
          </div>

          <p className="mt-5 text-sm text-[#4B5563]">This is to certify that</p>
          <p className="mt-1 text-2xl font-bold text-[#1E3A8A] sm:text-3xl">
            {certificate.student?.name || 'Learner'}
          </p>
          <div className="mx-auto my-4 h-0.5 w-44 bg-[#93C5FD]" />
          <p className="text-sm text-[#4B5563]">has successfully completed</p>
          <p className="mt-1 text-xl font-bold text-[#111827]">{certificate.course?.title}</p>
          <p className="mt-1.5 text-xs text-[#4B5563]">{getAttribution(certificate.course)}</p>

          <div className="mt-8 grid grid-cols-1 gap-4 border-t border-[#F3F4F6] pt-6 text-xs sm:grid-cols-3">
            <div>
              <p className="font-semibold uppercase tracking-wide text-[#6B7280]">Issue Date</p>
              <p className="mt-1 text-sm font-semibold text-[#111827]">
                {new Date(certificate.issuedAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            </div>
            <div>
              <p className="font-semibold uppercase tracking-wide text-[#6B7280]">Total Duration</p>
              <p className="mt-1 text-sm font-semibold text-[#111827]">
                {formatDuration(certificate.course?.totalDuration || 0)}
              </p>
            </div>
            <div>
              <p className="font-semibold uppercase tracking-wide text-[#6B7280]">Certificate ID</p>
              <p className="mt-1 font-mono text-sm font-semibold text-[#111827]">
                {certificate.certificateNumber}
              </p>
            </div>
          </div>

          <div className="mt-8 border-t border-[#F3F4F6] pt-4 text-xs text-[#6B7280]">
            Verified by <strong className="text-[#111827]">Learnify Platform</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
