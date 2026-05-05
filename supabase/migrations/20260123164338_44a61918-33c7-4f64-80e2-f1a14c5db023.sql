-- v7.2.4: Clear stuck HR values below 40 BPM (numeric format only)
UPDATE vitalfusion_results 
SET vitals = jsonb_set(vitals, '{heartRate}', '0')
WHERE jsonb_typeof(vitals->'heartRate') = 'number' 
  AND (vitals->>'heartRate')::numeric < 40;