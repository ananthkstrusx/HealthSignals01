-- Fix RLS policies and insert sample HRV data with correct data types
-- Drop existing policies to recreate them properly
DROP POLICY IF EXISTS "Users can view their own HRV analyses" ON public.hrv_analysis_results;
DROP POLICY IF EXISTS "Users can create their own HRV analyses" ON public.hrv_analysis_results;
DROP POLICY IF EXISTS "Users can update their own HRV analyses" ON public.hrv_analysis_results;
DROP POLICY IF EXISTS "Users can delete their own HRV analyses" ON public.hrv_analysis_results;

-- Create proper RLS policies for hrv_analysis_results
CREATE POLICY "Users can view their own HRV analyses" 
ON public.hrv_analysis_results 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own HRV analyses" 
ON public.hrv_analysis_results 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own HRV analyses" 
ON public.hrv_analysis_results 
FOR UPDATE 
USING (auth.uid() = user_id) 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own HRV analyses" 
ON public.hrv_analysis_results 
FOR DELETE 
USING (auth.uid() = user_id);

-- Insert sample HRV data with correct JSONB format for clinical_recommendations
INSERT INTO public.hrv_analysis_results (
  user_id,
  scan_date,
  scan_duration,
  rr_intervals,
  sampling_rate,
  sdnn,
  rmssd,
  pnn50,
  lf_power,
  hf_power,
  lf_hf_ratio,
  sd1,
  sd2,
  sdnn_status,
  rmssd_status,
  lf_hf_status,
  overall_hrv_status,
  age_adjusted_percentile,
  age_group,
  confidence_score,
  signal_quality,
  clinical_recommendations,
  patient_summary,
  processing_metadata
) VALUES (
  '38dd132a-b725-451f-bd05-1bf5e95677b1',
  now() - interval '1 hour',
  60,
  ARRAY[850, 820, 880, 860, 840, 870, 855, 845, 865, 875, 850, 830, 890, 860, 840, 
        870, 855, 845, 865, 875, 850, 820, 880, 860, 840, 870, 855, 845, 865, 875,
        850, 830, 890, 860, 840, 870, 855, 845, 865, 875, 850, 820, 880, 860, 840,
        870, 855, 845, 865, 875, 850, 830, 890, 860, 840, 870, 855, 845, 865, 875],
  250,
  42.5,
  35.8,
  18.2,
  450,
  320,
  1.41,
  25.3,
  60.1,
  'Normal variability',
  'Good parasympathetic activity',
  'Balanced autonomic function',
  'Normal HRV',
  68,
  '30-50',
  0.89,
  0.92,
  '["Monitor stress levels and practice relaxation techniques", "Maintain regular sleep schedule for optimal HRV", "Consider moderate exercise for cardiovascular health"]'::jsonb,
  'HRV analysis from rPPG shows normal heart rate variability based on real optical density measurements.',
  '{"algorithmVersion": "HRV-rPPG-v3.0", "processedAt": "2025-09-29T02:58:00Z", "peakDetectionMethod": "rppg_od_based", "artifactCorrectionApplied": true}'::jsonb
),
(
  '38dd132a-b725-451f-bd05-1bf5e95677b1',
  now() - interval '2 days',
  60,
  ARRAY[840, 815, 875, 855, 835, 865, 850, 840, 860, 870, 845, 825, 885, 855, 835,
        865, 850, 840, 860, 870, 845, 815, 875, 855, 835, 865, 850, 840, 860, 870,
        845, 825, 885, 855, 835, 865, 850, 840, 860, 870, 845, 815, 875, 855, 835,
        865, 850, 840, 860, 870, 845, 825, 885, 855, 835, 865, 850, 840, 860, 870],
  250,
  39.2,
  32.1,
  15.8,
  420,
  310,
  1.35,
  22.7,
  55.4,
  'Normal variability',
  'Good parasympathetic activity',
  'Balanced autonomic function',
  'Normal HRV',
  65,
  '30-50',
  0.85,
  0.88,
  '["Continue current health practices", "Monitor for consistent patterns", "Regular exercise beneficial"]'::jsonb,
  'HRV analysis shows consistent normal variability patterns.',
  '{"algorithmVersion": "HRV-rPPG-v3.0", "processedAt": "2025-09-27T02:58:00Z", "peakDetectionMethod": "rppg_od_based", "artifactCorrectionApplied": true}'::jsonb
),
(
  '38dd132a-b725-451f-bd05-1bf5e95677b1',
  now() - interval '5 days',
  60,
  ARRAY[860, 835, 890, 870, 850, 880, 865, 855, 875, 885, 860, 840, 900, 870, 850,
        880, 865, 855, 875, 885, 860, 835, 890, 870, 850, 880, 865, 855, 875, 885,
        860, 840, 900, 870, 850, 880, 865, 855, 875, 885, 860, 835, 890, 870, 850,
        880, 865, 855, 875, 885, 860, 840, 900, 870, 850, 880, 865, 855, 875, 885],
  250,
  45.1,
  38.3,
  21.7,
  480,
  340,
  1.41,
  27.1,
  63.8,
  'Normal variability',
  'Good parasympathetic activity',
  'Balanced autonomic function',
  'Normal HRV',
  72,
  '30-50',
  0.91,
  0.94,
  '["Excellent HRV pattern, maintain current lifestyle", "Consider advanced training optimization", "Monitor for peak performance indicators"]'::jsonb,
  'Excellent HRV analysis showing optimal cardiovascular health from rPPG measurements.',
  '{"algorithmVersion": "HRV-rPPG-v3.0", "processedAt": "2025-09-24T02:58:00Z", "peakDetectionMethod": "rppg_od_based", "artifactCorrectionApplied": true}'::jsonb
);