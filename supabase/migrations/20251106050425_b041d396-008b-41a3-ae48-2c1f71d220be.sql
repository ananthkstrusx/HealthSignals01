-- Add RLS policies for cognitive_file_uploads table
-- This table stores files uploaded during cognitive assessments

CREATE POLICY "Users can view their own cognitive file uploads"
  ON public.cognitive_file_uploads
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_assessment_sessions
      WHERE user_assessment_sessions.id = cognitive_file_uploads.session_id
        AND user_assessment_sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert their own cognitive file uploads"
  ON public.cognitive_file_uploads
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_assessment_sessions
      WHERE user_assessment_sessions.id = cognitive_file_uploads.session_id
        AND user_assessment_sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own cognitive file uploads"
  ON public.cognitive_file_uploads
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.user_assessment_sessions
      WHERE user_assessment_sessions.id = cognitive_file_uploads.session_id
        AND user_assessment_sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their own cognitive file uploads"
  ON public.cognitive_file_uploads
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.user_assessment_sessions
      WHERE user_assessment_sessions.id = cognitive_file_uploads.session_id
        AND user_assessment_sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Medical providers can view cognitive file uploads"
  ON public.cognitive_file_uploads
  FOR SELECT
  USING (
    public.has_role(auth.uid(), 'medical_provider') OR 
    public.has_role(auth.uid(), 'physician') OR
    public.has_role(auth.uid(), 'nurse')
  );

CREATE POLICY "Admins can manage all cognitive file uploads"
  ON public.cognitive_file_uploads
  FOR ALL
  USING (
    public.has_role(auth.uid(), 'super_user') OR 
    public.has_role(auth.uid(), 'org_admin')
  );

-- Add RLS policies for cognitive_task_responses table
-- This table stores user responses to cognitive assessment tasks

CREATE POLICY "Users can view their own cognitive task responses"
  ON public.cognitive_task_responses
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_assessment_sessions
      WHERE user_assessment_sessions.id = cognitive_task_responses.session_id
        AND user_assessment_sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert their own cognitive task responses"
  ON public.cognitive_task_responses
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_assessment_sessions
      WHERE user_assessment_sessions.id = cognitive_task_responses.session_id
        AND user_assessment_sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own cognitive task responses"
  ON public.cognitive_task_responses
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.user_assessment_sessions
      WHERE user_assessment_sessions.id = cognitive_task_responses.session_id
        AND user_assessment_sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their own cognitive task responses"
  ON public.cognitive_task_responses
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.user_assessment_sessions
      WHERE user_assessment_sessions.id = cognitive_task_responses.session_id
        AND user_assessment_sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Medical providers can view cognitive task responses"
  ON public.cognitive_task_responses
  FOR SELECT
  USING (
    public.has_role(auth.uid(), 'medical_provider') OR 
    public.has_role(auth.uid(), 'physician') OR
    public.has_role(auth.uid(), 'nurse')
  );

CREATE POLICY "Admins can manage all cognitive task responses"
  ON public.cognitive_task_responses
  FOR ALL
  USING (
    public.has_role(auth.uid(), 'super_user') OR 
    public.has_role(auth.uid(), 'org_admin')
  );

-- Add helpful comments
COMMENT ON TABLE public.cognitive_file_uploads IS 'Stores files uploaded during cognitive assessments with RLS policies for user privacy and medical provider access';
COMMENT ON TABLE public.cognitive_task_responses IS 'Stores user responses to cognitive assessment tasks with RLS policies for user privacy and medical provider access';