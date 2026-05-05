
import { supabase } from '@/integrations/supabase/client';

interface GenericAIApiPayload {
  [key: string]: any;
}

interface GenericAIApiResponse {
  risk_score: number;
  confidence_score?: number;
  risk_level?: 'low' | 'moderate' | 'high' | 'very_high';
  recommendations?: string[];
  risk_factors?: Record<string, any>;
  biomarkers?: Record<string, any>;
  [key: string]: any;
}

/**
 * SECURITY FIX: Credentials are now read server-side by the edge function.
 * Client only passes disease type and payload — no secrets.
 */
export async function callGenericAIApi(
  userId: string,
  diseaseType: 'cvd' | 'liver' | 'prediabetes' | 'copd' | 'ckd',
  payload: GenericAIApiPayload
): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    console.log(`Calling ${diseaseType.toUpperCase()} API via server-to-server`, {
      payloadKeys: Object.keys(payload),
      timestamp: new Date().toISOString()
    });

    // SECURITY FIX: No credentials passed from client — edge function reads them server-side
    const { data, error } = await supabase.functions.invoke('disease-progression-api', {
      body: payload,
      headers: {
        'x-disease-type': diseaseType,
      }
    });

    console.log('Disease progression edge function response:', { hasData: !!data, hasError: !!error });

    if (error) {
      console.error('Edge function error:', error);
      throw new Error(`Server request failed: ${error.message}`);
    }

    if (data && typeof data === 'object' && data.error && !data.success) {
      throw new Error(`${diseaseType.toUpperCase()} API error (${data.statusCode || 'unknown'}): ${data.error}`);
    }

    return {
      success: true,
      data
    };
  } catch (error) {
    console.error(`Error calling ${diseaseType.toUpperCase()} API:`, error);
    
    let errorMessage = 'Unknown error occurred';
    
    if (error instanceof Error) {
      if (error.message.includes('Failed to fetch') || error.message.includes('Failed to send a request')) {
        errorMessage = 'Network error: Unable to connect to the server. Please check your network connection.';
      } else if (error.message.includes('timeout')) {
        errorMessage = 'Request timeout: The API took too long to respond.';
      } else if (error.message.includes('not properly configured')) {
        errorMessage = 'Configuration error: Please check your API settings.';
      } else if (error.message.includes('API error')) {
        errorMessage = error.message;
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
