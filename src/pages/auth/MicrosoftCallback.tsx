import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';

const MicrosoftCallback: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Processing Microsoft Teams connection...');

  useEffect(() => {
    const processCallback = async () => {
      try {
        // Extract authorization code and state from URL
        const code = searchParams.get('code');
        const state = searchParams.get('state'); // This contains the user ID
        const error = searchParams.get('error');
        const errorDescription = searchParams.get('error_description');

        if (error) {
          throw new Error(errorDescription || error);
        }

        if (!code || !state) {
          throw new Error('Missing authorization code or state parameter');
        }

        setMessage('Exchanging authorization code for access token...');

        // Call edge function to exchange code for tokens
        const { data, error: callbackError } = await supabase.functions.invoke('teams-oauth-callback', {
          body: {
            code,
            userId: state,
          },
        });

        if (callbackError) {
          throw callbackError;
        }

        if (!data?.success) {
          throw new Error(data?.error || 'Failed to connect Microsoft Teams');
        }

        setStatus('success');
        setMessage('Microsoft Teams connected successfully! Redirecting...');

        // Redirect to settings or dashboard after 2 seconds
        setTimeout(() => {
          navigate('/settings/integrations');
        }, 2000);
      } catch (error: any) {
        console.error('OAuth callback error:', error);
        setStatus('error');
        setMessage(error.message || 'Failed to connect Microsoft Teams');
      }
    };

    processCallback();
  }, [searchParams, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {status === 'loading' && <Loader2 className="h-5 w-5 animate-spin" />}
            {status === 'success' && <CheckCircle className="h-5 w-5 text-green-600" />}
            {status === 'error' && <AlertTriangle className="h-5 w-5 text-red-600" />}
            Microsoft Teams Integration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant={status === 'error' ? 'destructive' : 'default'}>
            <AlertDescription>{message}</AlertDescription>
          </Alert>
          
          {status === 'error' && (
            <div className="mt-4">
              <button
                onClick={() => navigate('/settings/integrations')}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition"
              >
                Return to Settings
              </button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default MicrosoftCallback;
