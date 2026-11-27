import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { authService } from '@/services/auth.service';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState(token ? 'verifying' : 'error');
  const [message, setMessage] = useState(token ? 'Verifying your email...' : 'Verification token is missing.');

  useEffect(() => {
    if (!token) return;
    authService
      .verifyEmail(token)
      .then(() => {
        setStatus('success');
        setMessage('Your email has been verified successfully.');
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err.response?.data?.message || 'Verification failed or token expired.');
      });
  }, [token]);

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <Card className="w-full text-center">
        <CardContent className="space-y-4 pt-8 pb-8">
          {status === 'success' && <CheckCircle2 className="mx-auto h-10 w-10 text-[#16A34A]" />}
          {status === 'error' && <XCircle className="mx-auto h-10 w-10 text-[#DC2626]" />}
          <h1 className="text-xl font-bold text-[#111827]">Email Verification</h1>
          <p className="text-sm text-[#4B5563]">{message}</p>
          <Link to="/" className="inline-block pt-2">
            <Button size="sm">Continue to Learnify</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
