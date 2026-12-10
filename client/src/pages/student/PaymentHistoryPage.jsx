import { useQuery } from '@tanstack/react-query';
import { paymentService } from '@/services/payment.service';
import { formatINR } from '@/utils/formatters';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/common/LoadingSkeleton';

export function PaymentHistoryPage() {
  const { data: payments = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['student', 'payments'],
    queryFn: paymentService.getMyPayments,
  });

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
