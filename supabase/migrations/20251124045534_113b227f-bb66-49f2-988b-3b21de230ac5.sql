-- Create senior care notes table
CREATE TABLE IF NOT EXISTS public.senior_care_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  senior_id UUID NOT NULL,
  author_id UUID NOT NULL,
  author_name TEXT NOT NULL,
  note_text TEXT NOT NULL CHECK (char_length(note_text) <= 2000),
  category TEXT NOT NULL CHECK (category IN ('observation', 'incident', 'general')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.senior_care_notes ENABLE ROW LEVEL SECURITY;

-- Create index for faster queries
CREATE INDEX idx_senior_care_notes_senior_id ON public.senior_care_notes(senior_id);
CREATE INDEX idx_senior_care_notes_created_at ON public.senior_care_notes(created_at DESC);

-- RLS Policies
-- Caregivers can view notes for seniors they manage
CREATE POLICY "Caregivers can view care notes for their seniors"
ON public.senior_care_notes
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM senior_consent_management
    WHERE senior_consent_management.senior_id = senior_care_notes.senior_id
    AND senior_consent_management.caregiver_id = auth.uid()
    AND senior_consent_management.consent_status = 'approved'
  )
);

-- Authenticated users can create notes
CREATE POLICY "Authenticated users can create care notes"
ON public.senior_care_notes
FOR INSERT
WITH CHECK (
  auth.uid() = author_id
  AND EXISTS (
    SELECT 1 FROM senior_consent_management
    WHERE senior_consent_management.senior_id = senior_care_notes.senior_id
    AND senior_consent_management.caregiver_id = auth.uid()
    AND senior_consent_management.consent_status = 'approved'
  )
);

-- Authors can update their own notes
CREATE POLICY "Authors can update their own care notes"
ON public.senior_care_notes
FOR UPDATE
USING (auth.uid() = author_id)
WITH CHECK (auth.uid() = author_id);

-- Authors can delete their own notes
CREATE POLICY "Authors can delete their own care notes"
ON public.senior_care_notes
FOR DELETE
USING (auth.uid() = author_id);

-- Create trigger for automatic timestamp updates
CREATE OR REPLACE FUNCTION update_senior_care_notes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_senior_care_notes_updated_at
BEFORE UPDATE ON public.senior_care_notes
FOR EACH ROW
EXECUTE FUNCTION update_senior_care_notes_updated_at();

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE senior_care_notes;
