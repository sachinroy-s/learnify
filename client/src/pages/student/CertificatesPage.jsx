import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Award, Check, Copy, Download, Eye, X } from 'lucide-react';
import { toast } from 'sonner';
import { studentService } from '@/services/student.service';
import { formatDuration } from '@/utils/formatters';
import { triggerBlobDownload } from '@/utils/download';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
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

export function CertificatesPage() {
  const [selectedCert, setSelectedCert] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const { data: certificates = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['student', 'certificates'],
    queryFn: studentService.getMyCertificates,
  });

  const handleDownload = async (cert) => {
    setDownloadingId(cert._id);
    try {
      const blob = await studentService.downloadCertificatePdf(cert._id);
      const slugPart = (cert.course?.slug || 'course').replace(/[^a-zA-Z0-9_-]/g, '-');
      triggerBlobDownload(blob, `Learnify-Certificate-${slugPart}.pdf`);
      toast.success('Certificate PDF downloaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to download certificate PDF');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleCopyVerifyLink = async (cert) => {
    const verifyUrl = `${window.location.origin}/verify/${cert.certificateNumber}`;
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopiedId(cert._id);
      toast.success('Verification link copied');
      setTimeout(() => setCopiedId((prev) => (prev === cert._id ? null : prev)), 2000);
    } catch {
      toast.error('Unable to copy link. Please copy it from the preview.');
    }
  };

  if (isLoading) return <Skeleton className="h-48 w-full" />;
  if (isError) return <ErrorState message="Unable to load your certificates." onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-[#111827]">My Certificates</h2>
      {certificates.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2">
          {certificates.map((cert) => {
            const isDownloading = downloadingId === cert._id;
            const isCopied = copiedId === cert._id;
            return (
              <div
                key={cert._id}
                className="flex flex-col justify-between gap-4 rounded-lg border border-[#E5E7EB] bg-white p-5 shadow-xs"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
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

                <div className="flex flex-wrap items-center gap-2 border-t border-[#F3F4F6] pt-3">
                  <Button
                    size="sm"
                    onClick={() => handleDownload(cert)}
                    isLoading={isDownloading}
                    disabled={isDownloading}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download PDF
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedCert(cert)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleCopyVerifyLink(cert)}
                  >
                    {isCopied ? <Check className="h-3.5 w-3.5 text-[#0D9488]" /> : <Copy className="h-3.5 w-3.5" />}
                    {isCopied ? 'Copied' : 'Copy verify link'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No certificates earned yet"
          description="Complete 100% of an enrolled course to unlock your verified certificate."
        />
      )}

      {/* HTML Certificate Preview Modal */}
      {selectedCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-3xl overflow-hidden rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-3">
              <span className="text-sm font-semibold text-[#111827]">
                Certificate Preview
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => handleDownload(selectedCert)}
                  isLoading={downloadingId === selectedCert._id}
                  disabled={downloadingId === selectedCert._id}
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PDF
                </Button>
                <button
                  type="button"
                  onClick={() => setSelectedCert(null)}
                  className="rounded p-1 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
                  aria-label="Close preview"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="bg-[#F9FAFB] p-6">
              <div className="rounded-lg border-2 border-[#2563EB] bg-white p-2">
                <div className="rounded border border-[#BFDBFE] px-6 py-8 text-center">
                  <div className="mb-3 inline-flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-[#2563EB] text-xs font-bold text-white">
                      L
                    </span>
                    <span className="text-lg font-bold text-[#2563EB]">Learnify</span>
                  </div>

                  <h3 className="text-2xl font-bold text-[#111827]">Certificate of Completion</h3>
                  <p className="mt-4 text-xs text-[#4B5563]">This is to certify that</p>
                  <p className="mt-1 text-2xl font-bold text-[#1E3A8A]">
                    {selectedCert.student?.name || 'Learner'}
                  </p>
                  <div className="mx-auto my-3 h-0.5 w-40 bg-[#93C5FD]" />
                  <p className="text-xs text-[#4B5563]">has successfully completed</p>
                  <p className="mt-1 text-lg font-bold text-[#111827]">
                    {selectedCert.course?.title}
                  </p>
                  <p className="mt-1 text-xs text-[#4B5563]">
                    {getAttribution(selectedCert.course)}
                  </p>

                  <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#F3F4F6] pt-4 text-xs sm:grid-cols-3">
                    <div>
                      <p className="font-semibold uppercase tracking-wide text-[#6B7280]">
                        Completion Date
                      </p>
                      <p className="mt-0.5 font-semibold text-[#111827]">
                        {new Date(selectedCert.issuedAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold uppercase tracking-wide text-[#6B7280]">
                        Total Duration
                      </p>
                      <p className="mt-0.5 font-semibold text-[#111827]">
                        {formatDuration(selectedCert.course?.totalDuration || 0)}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold uppercase tracking-wide text-[#6B7280]">
                        Certificate ID
                      </p>
                      <p className="mt-0.5 font-mono font-semibold text-[#111827]">
                        {selectedCert.certificateNumber}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-[#F3F4F6] pt-4 text-xs text-[#6B7280] sm:flex-row">
                    <span>Signed by <strong className="text-[#111827]">Learnify Platform</strong></span>
                    <span className="font-mono">
                      Verify at {window.location.origin}/verify/{selectedCert.certificateNumber}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
