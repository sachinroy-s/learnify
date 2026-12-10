import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { paymentService } from '@/services/payment.service';
import { formatINR } from '@/utils/formatters';
import { triggerBlobDownload } from '@/utils/download';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/common/LoadingSkeleton';

export function PaymentHistoryPage() {
  const [downloadingId, setDownloadingId] = useState(null);

  const { data: payments = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['student', 'payments'],
    queryFn: paymentService.getMyPayments,
  });

  const handleDownloadReceipt = async (payment) => {
    setDownloadingId(payment._id);
    try {
      const blob = await paymentService.downloadReceiptPdf(payment._id);
      const shortId = payment._id.slice(-8).toUpperCase();
      triggerBlobDownload(blob, `Learnify-Receipt-RCP-${shortId}.pdf`);
      toast.success('Receipt PDF downloaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to download receipt PDF');
    } finally {
      setDownloadingId(null);
    }
  };

  if (isLoading) return <Skeleton className="h-48 w-full" />;
  if (isError) return <ErrorState message="Unable to load payment history." onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-[#111827]">Payment History</h2>
      {payments.length > 0 ? (
        <div className="overflow-x-auto rounded-lg border border-[#E5E7EB] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs uppercase text-[#6B7280]">
              <tr>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {payments.map((p) => (
                <tr key={p._id}>
                  <td className="px-4 py-3 font-medium text-[#111827]">{p.course?.title || 'Course'}</td>
                  <td className="px-4 py-3 font-mono">{formatINR(p.amount)}</td>
                  <td className="px-4 py-3">
                    <Badge variant={p.paymentStatus === 'paid' ? 'success' : 'warning'}>
                      {p.paymentStatus}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#6B7280]">{p.providerOrderId}</td>
                  <td className="px-4 py-3 text-xs text-[#6B7280]">
                    {new Date(p.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {p.paymentStatus === 'paid' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDownloadReceipt(p)}
                        isLoading={downloadingId === p._id}
                        disabled={downloadingId === p._id}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download receipt
                      </Button>
                    ) : (
                      <span className="text-xs text-[#9CA3AF]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No payments yet" description="Your course purchase receipts will appear here." />
      )}
    </div>
  );
}
