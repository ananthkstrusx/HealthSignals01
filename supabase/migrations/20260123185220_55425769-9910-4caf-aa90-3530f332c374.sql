-- v7.3.0: Database Decontamination - Reset contaminated baselines only

-- 1A: Reset contaminated baseline records (NULL out poisoned baselines)
UPDATE vbse_user_vital_baselines 
SET 
  hr_resting_baseline = NULL,
  hrv_rmssd_baseline = NULL,
  rolling_7day_hr = NULL,
  rolling_7day_hrv = NULL,
  rolling_7day_br = NULL,
  spo2_baseline = NULL,
  bp_systolic_proxy = NULL,
  bp_diastolic_proxy = NULL,
  baseline_confidence = 0.1,
  updated_at = NOW()
WHERE 
  hr_resting_baseline IN (40, 60, 68, 72, 93)
  OR hrv_rmssd_baseline IN (40, 35, 28);

-- 1B: Reset ABSE personal baselines with stuck values  
UPDATE abse_personal_baselines
SET 
  heart_rate_baseline = NULL,
  baseline_confidence = 0.1,
  updated_at = NOW()
WHERE heart_rate_baseline IN (40, 60, 68, 72, 93);

-- 1C: Delete stuck HRV records entirely (since NOT NULL constraint prevents NULL updates)
DELETE FROM hrv_analysis_results 
WHERE rmssd IN (40, 35, 28) OR sdnn = 50;