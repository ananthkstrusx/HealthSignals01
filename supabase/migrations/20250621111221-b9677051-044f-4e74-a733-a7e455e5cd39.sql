
-- Add hydration_percentage to ai_biomarker_readings vitals
-- Update the vitals jsonb structure to include hydration_percentage
-- This is flexible since we're using jsonb - no schema changes needed for existing data

-- Add hydration reference ranges
INSERT INTO biomarker_reference_ranges (biomarker_name, min_value, max_value, unit, interpretation_low, interpretation_normal, interpretation_high)
VALUES 
('hydration_percentage', 55.0, 75.0, '%', 'Dehydrated - Increase fluid intake', 'Well hydrated', 'Overhydrated - Monitor fluid balance')
ON CONFLICT (biomarker_name) DO UPDATE SET
  min_value = EXCLUDED.min_value,
  max_value = EXCLUDED.max_value,
  unit = EXCLUDED.unit,
  interpretation_low = EXCLUDED.interpretation_low,
  interpretation_normal = EXCLUDED.interpretation_normal,
  interpretation_high = EXCLUDED.interpretation_high;

-- Update biomarker_visualization_settings to include hydration
UPDATE biomarker_visualization_settings 
SET enabled_biomarkers = enabled_biomarkers || '["hydration_percentage"]'::jsonb
WHERE NOT (enabled_biomarkers ? 'hydration_percentage');
