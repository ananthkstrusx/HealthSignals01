-- CLEANUP: Delete contaminated VitalFusion data for fresh start
-- User: 525f5a5a-125a-4ce8-a3f7-df9aef1235f5

-- Delete contaminated vitalfusion_results (HR stuck at 93, BP at 108/71)
DELETE FROM vitalfusion_results 
WHERE user_id = '525f5a5a-125a-4ce8-a3f7-df9aef1235f5';

-- Delete contaminated VBSE baselines (HR baseline was ~53, incorrect)
DELETE FROM vbse_user_vital_baselines 
WHERE user_id = '525f5a5a-125a-4ce8-a3f7-df9aef1235f5';

-- Delete any VBSE stabilized vitals
DELETE FROM vbse_stabilized_vitals 
WHERE user_id = '525f5a5a-125a-4ce8-a3f7-df9aef1235f5';

-- Also clean up ABSE tables that might have contaminated data
DELETE FROM abse_stabilized_readings 
WHERE user_id = '525f5a5a-125a-4ce8-a3f7-df9aef1235f5';

DELETE FROM abse_personal_baselines 
WHERE user_id = '525f5a5a-125a-4ce8-a3f7-df9aef1235f5';

DELETE FROM abse_temporal_filters 
WHERE user_id = '525f5a5a-125a-4ce8-a3f7-df9aef1235f5';