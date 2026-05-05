
-- Add bilirubin reference ranges
INSERT INTO biomarker_reference_ranges (biomarker_name, min_value, max_value, unit, interpretation_low, interpretation_normal, interpretation_high)
VALUES 
('bilirubin', 0.2, 1.2, 'mg/dL', 'Low bilirubin levels - may indicate nutritional deficiency', 'Normal liver function', 'Elevated bilirubin - possible liver dysfunction or hemolysis')
ON CONFLICT (biomarker_name) DO UPDATE SET
  min_value = EXCLUDED.min_value,
  max_value = EXCLUDED.max_value,
  unit = EXCLUDED.unit,
  interpretation_low = EXCLUDED.interpretation_low,
  interpretation_normal = EXCLUDED.interpretation_normal,
  interpretation_high = EXCLUDED.interpretation_high;

-- Update biomarker_visualization_settings to include bilirubin
UPDATE biomarker_visualization_settings 
SET enabled_biomarkers = enabled_biomarkers || '["bilirubin"]'::jsonb
WHERE NOT (enabled_biomarkers ? 'bilirubin');
