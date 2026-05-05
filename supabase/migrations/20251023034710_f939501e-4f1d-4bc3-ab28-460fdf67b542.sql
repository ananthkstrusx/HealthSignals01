-- Add profile fields to medical_teams table
ALTER TABLE public.medical_teams
ADD COLUMN IF NOT EXISTS qualifications TEXT,
ADD COLUMN IF NOT EXISTS date_of_birth DATE,
ADD COLUMN IF NOT EXISTS medical_license_number VARCHAR(100),
ADD COLUMN IF NOT EXISTS license_expiry_date DATE,
ADD COLUMN IF NOT EXISTS license_state VARCHAR(50),
ADD COLUMN IF NOT EXISTS board_certifications TEXT[],
ADD COLUMN IF NOT EXISTS years_of_experience INTEGER,
ADD COLUMN IF NOT EXISTS languages_spoken TEXT[],
ADD COLUMN IF NOT EXISTS biography TEXT,
ADD COLUMN IF NOT EXISTS education TEXT;

-- Create physician ratings table
CREATE TABLE IF NOT EXISTS public.physician_ratings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  physician_id UUID NOT NULL REFERENCES public.medical_teams(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(patient_id, physician_id)
);

-- Enable RLS
ALTER TABLE public.physician_ratings ENABLE ROW LEVEL SECURITY;

-- Patients can view all ratings
CREATE POLICY "Anyone can view physician ratings"
ON public.physician_ratings
FOR SELECT
USING (true);

-- Patients can create their own ratings
CREATE POLICY "Patients can create their own ratings"
ON public.physician_ratings
FOR INSERT
WITH CHECK (auth.uid() = patient_id);

-- Patients can update their own ratings
CREATE POLICY "Patients can update their own ratings"
ON public.physician_ratings
FOR UPDATE
USING (auth.uid() = patient_id)
WITH CHECK (auth.uid() = patient_id);

-- Patients can delete their own ratings
CREATE POLICY "Patients can delete their own ratings"
ON public.physician_ratings
FOR DELETE
USING (auth.uid() = patient_id);

-- Add trigger for updating timestamp
CREATE TRIGGER update_physician_ratings_updated_at
BEFORE UPDATE ON public.physician_ratings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_physician_ratings_physician ON public.physician_ratings(physician_id);
CREATE INDEX IF NOT EXISTS idx_physician_ratings_patient ON public.physician_ratings(patient_id);

-- Create view for average ratings
CREATE OR REPLACE VIEW public.physician_average_ratings AS
SELECT 
  physician_id,
  COUNT(*) as total_ratings,
  AVG(rating) as average_rating,
  COUNT(CASE WHEN rating = 5 THEN 1 END) as five_star_count,
  COUNT(CASE WHEN rating = 4 THEN 1 END) as four_star_count,
  COUNT(CASE WHEN rating = 3 THEN 1 END) as three_star_count,
  COUNT(CASE WHEN rating = 2 THEN 1 END) as two_star_count,
  COUNT(CASE WHEN rating = 1 THEN 1 END) as one_star_count
FROM public.physician_ratings
GROUP BY physician_id;

-- Grant access to view
GRANT SELECT ON public.physician_average_ratings TO authenticated;