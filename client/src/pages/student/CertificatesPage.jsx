import { useQuery } from '@tanstack/react-query';
import { Award } from 'lucide-react';
import { studentService } from '@/services/student.service';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/common/LoadingSkeleton';

export function CertificatesPage() {
  const { data: certificates = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['student', 'certificates'],
    queryFn: studentService.getMyCertificates,
  });

  if (isLoading) return <Skeleton className="h-48 w-full" />;
  if (isError) return <ErrorState message="Unable to load your certificates." onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-[#111827]">My Certificates</h2>
      {certificates.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2">
          {certificates.map((cert) => (
            <div
              key={cert._id}
              className="flex items-start gap-4 rounded-lg border border-[#E5E7EB] bg-white p-5 shadow-xs"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F0FDFA] text-[#0D9488]">
                <Award className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-semibold text-[#111827]">{cert.course?.title}</h3>
                <Badge variant="accent" className="font-mono">
                  {cert.certificateNumber}
                </Badge>
                <p className="text-xs text-[#6B7280]">
                  Issued on {new Date(cert.issuedAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No certificates earned yet"
          description="Complete 100% of an enrolled course to unlock your verified certificate."
        />
      )}
    </div>
  );
}
