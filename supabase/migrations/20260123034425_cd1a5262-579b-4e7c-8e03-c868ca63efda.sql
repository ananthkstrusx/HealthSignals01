-- Fix stuck baseline values for user 525f5a5a-125a-4ce8-a3f7-df9aef1235f5
-- Reset HR baseline and rolling history to force fresh calibration

UPDATE vbse_user_vital_baselines 
SET 
  hr_resting_baseline = NULL,  -- Force recalibration from next scan
  rolling_7day_hr = NULL,      -- Clear stuck 40 BPM history
  updated_at = NOW()
WHERE user_id = '525f5a5a-125a-4ce8-a3f7-df9aef1235f5';

-- Also clear any stuck 93 BPM or 60 BPM values in ABSE personal baselines
UPDATE abse_personal_baselines
SET 
  heart_rate_baseline = CASE 
    WHEN heart_rate_baseline = 93 OR heart_rate_baseline < 50 THEN NULL 
    ELSE heart_rate_baseline 
  END,
  updated_at = NOW()
WHERE user_id = '525f5a5a-125a-4ce8-a3f7-df9aef1235f5';