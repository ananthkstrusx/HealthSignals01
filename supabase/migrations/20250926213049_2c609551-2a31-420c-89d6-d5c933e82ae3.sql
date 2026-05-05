-- Remove problematic triggers and function that are blocking ai_biomarker_readings saves
-- These triggers try to call external AI training services that don't exist
-- Using CASCADE to drop all dependent triggers

-- Drop the trigger function and all dependent triggers in one command
DROP FUNCTION IF EXISTS trigger_ai_training() CASCADE;

-- This will automatically remove:
-- - trigger_ai_training_ai_biomarker_readings on ai_biomarker_readings
-- - trigger_ai_training_advanced_biomarkers_readings on advanced_biomarkers_readings  
-- - trigger_ai_training_aibvm_comprehensive_biomarkers on aibvm_comprehensive_biomarkers

-- Keep only essential triggers for timestamp updates