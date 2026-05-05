-- Add region and lab/provider partner fields to AIBVM tables

-- Add region field to participants table
ALTER TABLE aibvm_participants 
ADD COLUMN region text,
ADD COLUMN country text,
ADD COLUMN lab_partner_name text,
ADD COLUMN lab_partner_id text,
ADD COLUMN regulatory_approval_info jsonb DEFAULT '{}',
ADD COLUMN provider_organization text;

-- Add region tracking to measurements
ALTER TABLE aibvm_measurements
ADD COLUMN region text,
ADD COLUMN lab_partner_name text,
ADD COLUMN regulatory_compliance jsonb DEFAULT '{}';

-- Add region tracking to lab data
ALTER TABLE aibvm_lab_data
ADD COLUMN region text,
ADD COLUMN lab_partner_name text,
ADD COLUMN lab_partner_contact jsonb DEFAULT '{}';

-- Create lab partners table for managing approved labs by region
CREATE TABLE aibvm_lab_partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  organization text NOT NULL,
  region text NOT NULL,
  country text NOT NULL,
  contact_info jsonb DEFAULT '{}',
  certification_info jsonb DEFAULT '{}',
  regulatory_approvals jsonb DEFAULT '{}',
  status text NOT NULL DEFAULT 'active',
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Create regions configuration table
CREATE TABLE aibvm_regions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  region_name text NOT NULL UNIQUE,
  region_code text NOT NULL UNIQUE,
  countries text[] DEFAULT '{}',
  regulatory_requirements jsonb DEFAULT '{}',
  default_lab_partners text[] DEFAULT '{}',
  timezone text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Insert default regions
INSERT INTO aibvm_regions (region_name, region_code, countries, timezone) VALUES 
('North America', 'NA', ARRAY['United States', 'Canada', 'Mexico'], 'America/New_York'),
('Europe', 'EU', ARRAY['Germany', 'France', 'United Kingdom', 'Italy', 'Spain', 'Netherlands'], 'Europe/London'),
('Asia Pacific', 'APAC', ARRAY['Japan', 'South Korea', 'Australia', 'Singapore', 'India', 'China'], 'Asia/Tokyo'),
('Middle East & Africa', 'MEA', ARRAY['UAE', 'Saudi Arabia', 'South Africa', 'Egypt'], 'Asia/Dubai'),
('Latin America', 'LATAM', ARRAY['Brazil', 'Argentina', 'Chile', 'Colombia'], 'America/Sao_Paulo');

-- Add RLS policies for new tables
ALTER TABLE aibvm_lab_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE aibvm_regions ENABLE ROW LEVEL SECURITY;

-- Lab partners policies - restricted to Forecura/Trustr email addresses
CREATE POLICY "Lab partners access for Forecura emails" ON aibvm_lab_partners
FOR ALL USING (
  auth.jwt() ->> 'email' ~ '@(forecura\.ai|trustr\.ai)$'
);

-- Regions policies - read access for all AIBVM users, write access for Forecura emails
CREATE POLICY "Regions read access for AIBVM users" ON aibvm_regions
FOR SELECT USING (
  auth.jwt() ->> 'email' ~ '@(forecura\.ai|trustr\.ai)$'
);

CREATE POLICY "Regions write access for Forecura emails" ON aibvm_regions
FOR ALL USING (
  auth.jwt() ->> 'email' ~ '@(forecura\.ai|trustr\.ai)$'
);

-- Add triggers for updated_at
CREATE TRIGGER update_aibvm_lab_partners_updated_at
  BEFORE UPDATE ON aibvm_lab_partners
  FOR EACH ROW
  EXECUTE FUNCTION update_aibvm_updated_at_column();

CREATE TRIGGER update_aibvm_regions_updated_at
  BEFORE UPDATE ON aibvm_regions
  FOR EACH ROW
  EXECUTE FUNCTION update_aibvm_updated_at_column();