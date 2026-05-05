-- v8.0.0: Purge all v2 data for fresh start after architecture cleanup

-- Delete all outputs
DELETE FROM vitalfusion_v2_outputs;

-- Delete all scans
DELETE FROM vitalfusion_v2_scans;

-- Delete all calibration
DELETE FROM vitalfusion_v2_calibration;