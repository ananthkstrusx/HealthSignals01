
-- Enable RLS on lifestyle_recommendations table if not already enabled
ALTER TABLE public.lifestyle_recommendations ENABLE ROW LEVEL SECURITY;

-- Create policy for users to insert their own lifestyle recommendations
CREATE POLICY "Users can insert their own lifestyle recommendations" 
  ON public.lifestyle_recommendations 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- Create policy for users to view their own lifestyle recommendations
CREATE POLICY "Users can view their own lifestyle recommendations" 
  ON public.lifestyle_recommendations 
  FOR SELECT 
  USING (auth.uid() = user_id);

-- Create policy for users to update their own lifestyle recommendations
CREATE POLICY "Users can update their own lifestyle recommendations" 
  ON public.lifestyle_recommendations 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Create policy for users to delete their own lifestyle recommendations
CREATE POLICY "Users can delete their own lifestyle recommendations" 
  ON public.lifestyle_recommendations 
  FOR DELETE 
  USING (auth.uid() = user_id);
