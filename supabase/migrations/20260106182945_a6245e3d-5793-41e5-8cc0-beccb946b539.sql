-- Insert calibration for user based on new cuff readings: BP 131/87, HR 73
-- Latest scan showed: HR 46, BP 120/80
-- Offsets: Systolic +11, Diastolic +7, HR +27

INSERT INTO biomarker_calibration_settings (user_id, biomarker_type, calibration_factor, reference_value, last_calibrated, notes)
VALUES 
  ('883af1c6-6f07-40ee-8d3c-da44984d7d06', 'systolic_bp', 11, 131, NOW(), 'Manual calibration: Cuff reading 131 mmHg, Offset: +11 mmHg'),
  ('883af1c6-6f07-40ee-8d3c-da44984d7d06', 'diastolic_bp', 7, 87, NOW(), 'Manual calibration: Cuff reading 87 mmHg, Offset: +7 mmHg'),
  ('883af1c6-6f07-40ee-8d3c-da44984d7d06', 'heart_rate', 27, 73, NOW(), 'Manual calibration: Cuff reading 73 bpm, Offset: +27 bpm')
ON CONFLICT (user_id, biomarker_type) 
DO UPDATE SET 
  calibration_factor = EXCLUDED.calibration_factor,
  reference_value = EXCLUDED.reference_value,
  last_calibrated = EXCLUDED.last_calibrated,
  notes = EXCLUDED.notes,
  updated_at = NOW();