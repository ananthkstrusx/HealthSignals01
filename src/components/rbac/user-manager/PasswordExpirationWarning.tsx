import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function PasswordExpirationWarning({ userId }: { userId: string }) {
  const [daysRemaining, setDaysRemaining] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkPasswordExpiration();
  }, [userId]);

  const checkPasswordExpiration = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('password_expires_at')
        .eq('id', userId)
        .single();

      if (profile?.password_expires_at) {
        const expiresAt = new Date(profile.password_expires_at);
        const now = new Date();
        const daysLeft = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        setDaysRemaining(daysLeft);
      }
    } catch (error) {
      console.error('Error checking password expiration:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || daysRemaining === null || daysRemaining > 14) {
    return null;
  }

  const isExpired = daysRemaining <= 0;
  const isUrgent = daysRemaining <= 7;

  return (
    <Alert variant={isExpired ? 'destructive' : isUrgent ? 'default' : 'default'}>
      <AlertTriangle className="h-4 w-4" />
      <AlertTitle className="flex items-center gap-2">
        {isExpired ? 'Password Expired' : 'Password Expiring Soon'}
      </AlertTitle>
      <AlertDescription className="mt-2">
        {isExpired ? (
          <p>Your password has expired. Please change it immediately to continue using the system.</p>
        ) : (
          <p>
            Your password will expire in <strong>{daysRemaining} day{daysRemaining !== 1 ? 's' : ''}</strong>.
            Please change it soon to avoid being locked out.
          </p>
        )}
        <div className="mt-3 flex items-center gap-2">
          <Clock className="h-4 w-4" />
          <span className="text-sm">Passwords expire every 90 days for security</span>
        </div>
      </AlertDescription>
    </Alert>
  );
}
