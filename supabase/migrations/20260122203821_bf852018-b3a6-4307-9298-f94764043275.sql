-- Fix foreign key constraint: participant_scans.biomarker_reading_id should reference vitalfusion_results
-- Step 1: First remove orphaned records that reference IDs not in vitalfusion_results

-- Delete participant_scans records where biomarker_reading_id doesn't exist in vitalfusion_results
DELETE FROM public.participant_scans
WHERE biomarker_reading_id NOT IN (
  SELECT id FROM public.vitalfusion_results
);

-- Step 2: Drop the old foreign key constraint
ALTER TABLE public.participant_scans 
DROP CONSTRAINT IF EXISTS participant_scans_biomarker_reading_id_fkey;

-- Step 3: Add new foreign key constraint to vitalfusion_results
ALTER TABLE public.participant_scans 
ADD CONSTRAINT participant_scans_biomarker_reading_id_fkey 
FOREIGN KEY (biomarker_reading_id) 
REFERENCES public.vitalfusion_results(id) 
ON DELETE CASCADE;