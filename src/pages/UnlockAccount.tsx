import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, XCircle, Loader2, Shield } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export default function UnlockAccount() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'expired'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const token = searchParams.get('token');
    
    if (!token) {
      setStatus('error');
      setMessage('Invalid unlock link. No token provided.');
      return;
    }

    unlockAccount(token);
  }, [searchParams]);

  const unlockAccount = async (token: string) => {
    try {
      const { data, error } = await supabase.rpc('unlock_account_by_token', {
        p_unlock_token: token
      });

      if (error) {
        console.error('Unlock error:', error);
        setStatus('error');
        setMessage('Failed to unlock account. Please contact support.');
        return;
      }

      if (data === true) {
        setStatus('success');
        setMessage('Your account has been successfully unlocked. You can now log in.');
      } else {
        setStatus('expired');
        setMessage('This unlock link has expired or is invalid. Please contact support for assistance.');
      }
    } catch (error) {
      console.error('Unlock exception:', error);
      setStatus('error');
      setMessage('An unexpected error occurred. Please try again later.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-secondary/10 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4">
            {status === 'loading' && <Loader2 className="h-12 w-12 animate-spin text-primary" />}
            {status === 'success' && <CheckCircle className="h-12 w-12 text-green-500" />}
            {(status === 'error' || status === 'expired') && <XCircle className="h-12 w-12 text-destructive" />}
          </div>
          <CardTitle className="text-2xl">
            {status === 'loading' && 'Unlocking Account...'}
            {status === 'success' && 'Account Unlocked'}
            {status === 'error' && 'Unlock Failed'}
            {status === 'expired' && 'Link Expired'}
          </CardTitle>
          <CardDescription>
            {status === 'loading' && 'Please wait while we verify your unlock token'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert variant={status === 'success' ? 'default' : 'destructive'}>
            <Shield className="h-4 w-4" />
            <AlertDescription>{message}</AlertDescription>
          </Alert>

          {status === 'success' && (
            <div className="space-y-2">
              <Button
                onClick={() => navigate('/login')}
                className="w-full"
              >
                Go to Login
              </Button>
              <p className="text-xs text-center text-muted-foreground">
                Your account has been secured. Please use a strong password when logging in.
              </p>
            </div>
          )}

          {(status === 'error' || status === 'expired') && (
            <div className="space-y-2">
              <Button
                onClick={() => navigate('/login')}
                variant="outline"
                className="w-full"
              >
                Back to Login
              </Button>
              <p className="text-xs text-center text-muted-foreground">
                Need help? Contact support at support@forecura.ai
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
