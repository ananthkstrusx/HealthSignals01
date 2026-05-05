-- Update calibration offsets for user based on new cuff readings (139/93 mmHg)
-- Raw readings were 120/77, so new offsets: systolic +19, diastolic +16

UPDATE biomarker_calibration_settings 
SET calibration_factor = 19, 
    reference_value = 139, 
    notes = 'Updated: Cuff 139 mmHg, Raw 120 mmHg, Offset +19 mmHg',
    last_calibrated = NOW(),
    updated_at = NOW()
WHERE user_id = '525f5a5a-125a-4ce8-a3f7-df9aef1235f5' 
  AND biomarker_type = 'systolic_bp';

UPDATE biomarker_calibration_settings 
SET calibration_factor = 16, 
    reference_value = 93, 
    notes = 'Updated: Cuff 93 mmHg, Raw 77 mmHg, Offset +16 mmHg',
    last_calibrated = NOW(),
    updated_at = NOW()
WHERE user_id = '525f5a5a-125a-4ce8-a3f7-df9aef1235f5' 
  AND biomarker_type = 'diastolic_bp';

-- Reset heart rate offset to 0 (neutral) since we don't have new HR cuff reading
UPDATE biomarker_calibration_settings 
SET calibration_factor = 0, 
    notes = 'Reset to neutral - no new HR cuff reading provided',
    last_calibrated = NOW(),
    updated_at = NOW()
WHERE user_id = '525f5a5a-125a-4ce8-a3f7-df9aef1235f5' 
  AND biomarker_type = 'heart_rate';