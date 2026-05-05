-- Fix RLS policies for ASD sessions table to ensure proper data persistence

-- Drop existing policies
DROP POLICY IF EXISTS "Users can create their own ASD sessions" ON public.asd_sessions;
DROP POLICY IF EXISTS "Users can update their own ASD sessions" ON public.asd_sessions;
DROP POLICY IF EXISTS "Users can view their own ASD sessions" ON public.asd_sessions;

-- Create proper RLS policies with both USING and WITH CHECK constraints
CREATE POLICY "Users can create their own ASD sessions" ON public.asd_sessions
    FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ASD sessions" ON public.asd_sessions
    FOR UPDATE 
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own ASD sessions" ON public.asd_sessions
    FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own ASD sessions" ON public.asd_sessions
    FOR DELETE 
    USING (auth.uid() = user_id);

-- Ensure RLS is enabled on the table
ALTER TABLE public.asd_sessions ENABLE ROW LEVEL SECURITY;

-- Add trigger to automatically set updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_asd_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger if it doesn't exist
DROP TRIGGER IF EXISTS update_asd_sessions_updated_at_trigger ON public.asd_sessions;
CREATE TRIGGER update_asd_sessions_updated_at_trigger
    BEFORE UPDATE ON public.asd_sessions
    FOR EACH ROW
    EXECUTE FUNCTION public.update_asd_sessions_updated_at();

-- Fix related tables' RLS policies to ensure they reference sessions properly

-- Update asd_feature_summaries policies
DROP POLICY IF EXISTS "Users can create feature summaries for their sessions" ON public.asd_feature_summaries;
DROP POLICY IF EXISTS "Users can view feature summaries for their sessions" ON public.asd_feature_summaries;

CREATE POLICY "Users can create feature summaries for their sessions" ON public.asd_feature_summaries
    FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.asd_sessions 
        WHERE id = asd_feature_summaries.session_id 
        AND user_id = auth.uid()
    ));

CREATE POLICY "Users can view feature summaries for their sessions" ON public.asd_feature_summaries
    FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.asd_sessions 
        WHERE id = asd_feature_summaries.session_id 
        AND user_id = auth.uid()
    ));

-- Update asd_fusion_results policies
DROP POLICY IF EXISTS "Users can create fusion results for their sessions" ON public.asd_fusion_results;
DROP POLICY IF EXISTS "Users can view fusion results for their sessions" ON public.asd_fusion_results;

CREATE POLICY "Users can create fusion results for their sessions" ON public.asd_fusion_results
    FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.asd_sessions 
        WHERE id = asd_fusion_results.session_id 
        AND user_id = auth.uid()
    ));

CREATE POLICY "Users can view fusion results for their sessions" ON public.asd_fusion_results
    FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.asd_sessions 
        WHERE id = asd_fusion_results.session_id 
        AND user_id = auth.uid()
    ));

-- Update asd_observer_inputs policies
DROP POLICY IF EXISTS "Users can create observer inputs for their sessions" ON public.asd_observer_inputs;
DROP POLICY IF EXISTS "Users can view observer inputs for their sessions" ON public.asd_observer_inputs;

CREATE POLICY "Users can create observer inputs for their sessions" ON public.asd_observer_inputs
    FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.asd_sessions 
        WHERE id = asd_observer_inputs.session_id 
        AND user_id = auth.uid()
    ));

CREATE POLICY "Users can view observer inputs for their sessions" ON public.asd_observer_inputs
    FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.asd_sessions 
        WHERE id = asd_observer_inputs.session_id 
        AND user_id = auth.uid()
    ));

-- Update asd_questionnaire_responses policies
DROP POLICY IF EXISTS "Users can create questionnaire responses for their sessions" ON public.asd_questionnaire_responses;
DROP POLICY IF EXISTS "Users can view questionnaire responses for their sessions" ON public.asd_questionnaire_responses;

CREATE POLICY "Users can create questionnaire responses for their sessions" ON public.asd_questionnaire_responses
    FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.asd_sessions 
        WHERE id = asd_questionnaire_responses.session_id 
        AND user_id = auth.uid()
    ));

CREATE POLICY "Users can view questionnaire responses for their sessions" ON public.asd_questionnaire_responses
    FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.asd_sessions 
        WHERE id = asd_questionnaire_responses.session_id 
        AND user_id = auth.uid()
    ));

-- Update asd_reports policies
DROP POLICY IF EXISTS "Users can create reports for their sessions" ON public.asd_reports;
DROP POLICY IF EXISTS "Users can update reports for their sessions" ON public.asd_reports;
DROP POLICY IF EXISTS "Users can view reports for their sessions" ON public.asd_reports;

CREATE POLICY "Users can create reports for their sessions" ON public.asd_reports
    FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.asd_sessions 
        WHERE id = asd_reports.session_id 
        AND user_id = auth.uid()
    ));

CREATE POLICY "Users can update reports for their sessions" ON public.asd_reports
    FOR UPDATE
    USING (EXISTS (
        SELECT 1 FROM public.asd_sessions 
        WHERE id = asd_reports.session_id 
        AND user_id = auth.uid()
    ))
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.asd_sessions 
        WHERE id = asd_reports.session_id 
        AND user_id = auth.uid()
    ));

CREATE POLICY "Users can view reports for their sessions" ON public.asd_reports
    FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.asd_sessions 
        WHERE id = asd_reports.session_id 
        AND user_id = auth.uid()
    ));