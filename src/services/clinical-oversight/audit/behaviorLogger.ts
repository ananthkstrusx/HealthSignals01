/**
 * Clinical Oversight Behavior Logger
 * Async fire-and-forget write to Supabase after validation completes.
 * HIPAA/PDPA: No raw PHI stored — only derived checklist statuses and plain-language explanations.
 */

import { supabase } from '@/integrations/supabase/client';
import { ValidationOutput } from '../agent/types';

/**
 * Log a completed validation result to Supabase.
 * Errors are caught and logged to console — never thrown to UI.
 */
export async function logValidation(
  output: ValidationOutput,
  userId: string,
  scanId?: string
): Promise<void> {
  try {
    const payload = {
      user_id: userId,
      scan_id: scanId ?? null,
      agent_version: output.agentVersion,
      overall_status: output.overallStatus,
      checklist: output.checklist as unknown as import('@/integrations/supabase/types').Json,
      explanation: output.explanation,
      input_summary: null as import('@/integrations/supabase/types').Json,
    };

    const { error } = await supabase
      .from('clinical_oversight_validations')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(payload as any);

    if (error) {
      console.error('[ClinicalOversight] Failed to log validation:', error.message);
    }
  } catch (err) {
    console.error('[ClinicalOversight] Unexpected logging error:', err);
  }
}
