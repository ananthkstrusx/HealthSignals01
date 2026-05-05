
import { supabase } from '@/integrations/supabase/client';

interface ProxyRequestOptions {
  targetUrl: string;
  apiKey: string;
  oauthPassword?: string;
  payload: Record<string, any>;
}

interface ProxyResponse {
  success: boolean;
  data?: any;
  error?: string;
}

export async function callApiViaProxy({
  targetUrl,
  apiKey,
  oauthPassword,
  payload
}: ProxyRequestOptions): Promise<ProxyResponse> {
  try {
    console.log('Making proxy request to:', targetUrl);
    // SECURITY FIX: Log only non-sensitive metadata instead of full payload
    console.log('Request metadata:', {
      targetUrl,
      payloadKeys: Object.keys(payload),
      timestamp: new Date().toISOString()
    });

    if (!oauthPassword || oauthPassword.trim().length === 0) {
      throw new Error('Subscription key (OAuth password) is required but not provided');
    }

    // Use supabase.functions.invoke to call the edge function with proper auth
    const { data, error } = await supabase.functions.invoke('ai-api-proxy', {
      body: payload,
      headers: {
        'x-target-url': targetUrl,
        'x-subscription-key': oauthPassword.trim(), // Ensure no whitespace
      }
    });

    console.log('Edge function response:', { data, error });

    if (error) {
      console.error('Edge function error:', error);
      throw new Error(`Proxy request failed: ${error.message}`);
    }

    // Check if the response indicates an error from the target API
    if (data && typeof data === 'object' && data.error && !data.success) {
      throw new Error(`API error (${data.statusCode || 'unknown'}): ${data.error}`);
    }

    return {
      success: true,
      data
    };
  } catch (error) {
    console.error('Proxy service error:', error);
    
    let errorMessage = 'Unknown error occurred';
    
    if (error instanceof Error) {
      if (error.message.includes('Failed to fetch') || error.message.includes('Failed to send a request')) {
        errorMessage = 'Network error: Unable to connect to the proxy service. Please check your network connection.';
      } else if (error.message.includes('timeout')) {
        errorMessage = 'Request timeout: The API took too long to respond.';
      } else if (error.message.includes('Subscription key')) {
        errorMessage = 'Authentication error: Invalid or missing subscription key. Please check your API configuration.';
      } else if (error.message.includes('API error')) {
        errorMessage = error.message; // Keep the detailed API error message
      } else {
        errorMessage = error.message;
      }
    }
    
    return {
      success: false,
      error: errorMessage
    };
  }
}
