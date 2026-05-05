-- v8.2.0: Purge contaminated VitalFusion v2 data to allow fresh scans
-- This removes stuck value records that were saved due to the getNum filter bug

DELETE FROM vitalfusion_v2_outputs WHERE value = 0 OR value IS NULL;
DELETE FROM vitalfusion_v2_scans WHERE sqi_threshold_passed = false;

-- Add index for faster latest result queries
CREATE INDEX IF NOT EXISTS idx_vitalfusion_v2_scans_user_timestamp 
ON vitalfusion_v2_scans(user_id, scan_timestamp DESC)
WHERE sqi_threshold_passed = true;