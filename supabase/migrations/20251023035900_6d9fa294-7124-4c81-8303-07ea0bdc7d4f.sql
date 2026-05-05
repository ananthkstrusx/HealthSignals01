-- Create medical_team_members table
CREATE TABLE IF NOT EXISTS public.medical_team_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('physician', 'nurse', 'physician_assistant', 'care_coordinator', 'therapist')),
  specialization TEXT,
  email TEXT UNIQUE,
  phone TEXT,
  profile_image_url TEXT,
  bio TEXT,
  credentials TEXT,
  languages TEXT[],
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.medical_team_members ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Medical team members are viewable by authenticated users"
  ON public.medical_team_members
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Superusers can manage medical team members"
  ON public.medical_team_members
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role IN ('superuser', 'super_user', 'org_admin')
    )
  );

-- Create family_members table
CREATE TABLE IF NOT EXISTS public.family_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  senior_id UUID NOT NULL,
  name TEXT NOT NULL,
  relationship TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  is_primary_contact BOOLEAN NOT NULL DEFAULT false,
  can_book_appointments BOOLEAN NOT NULL DEFAULT false,
  can_view_medical_records BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own family members"
  ON public.family_members
  FOR SELECT
  USING (auth.uid() = senior_id);

CREATE POLICY "Users can manage their own family members"
  ON public.family_members
  FOR ALL
  USING (auth.uid() = senior_id);

-- Create updated_at triggers
CREATE TRIGGER update_medical_team_members_updated_at
  BEFORE UPDATE ON public.medical_team_members
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_family_members_updated_at
  BEFORE UPDATE ON public.family_members
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes
CREATE INDEX idx_medical_team_members_role ON public.medical_team_members(role);
CREATE INDEX idx_medical_team_members_is_active ON public.medical_team_members(is_active);
CREATE INDEX idx_family_members_senior_id ON public.family_members(senior_id);