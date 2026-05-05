-- COMPLETE PURGE: Remove all contaminated v2 data for fresh start
DELETE FROM vitalfusion_v2_outputs;
DELETE FROM vitalfusion_v2_scans;
DELETE FROM vitalfusion_v2_calibration;