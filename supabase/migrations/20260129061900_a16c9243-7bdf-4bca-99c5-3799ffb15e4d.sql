-- Step 1: Remove duplicate population batches (keep newest)
DELETE FROM acuvital_synthetic_population_data a
USING acuvital_synthetic_population_data b
WHERE a.run_id = b.run_id 
  AND a.batch_index = b.batch_index
  AND a.created_at < b.created_at;

-- Remove duplicate ECG batches (keep newest)
DELETE FROM acuvital_synthetic_ecg_data a
USING acuvital_synthetic_ecg_data b
WHERE a.run_id = b.run_id 
  AND a.batch_index = b.batch_index
  AND a.created_at < b.created_at;

-- Remove duplicate rPPG batches (keep newest)
DELETE FROM acuvital_synthetic_rppg_data a
USING acuvital_synthetic_rppg_data b
WHERE a.run_id = b.run_id 
  AND a.batch_index = b.batch_index
  AND a.created_at < b.created_at;

-- Remove duplicate BP batches (keep newest)
DELETE FROM acuvital_synthetic_bp_data a
USING acuvital_synthetic_bp_data b
WHERE a.run_id = b.run_id 
  AND a.batch_index = b.batch_index
  AND a.created_at < b.created_at;

-- Remove duplicate circadian batches (keep newest)  
DELETE FROM acuvital_synthetic_circadian_data a
USING acuvital_synthetic_circadian_data b
WHERE a.run_id = b.run_id 
  AND a.batch_index = b.batch_index
  AND a.created_at < b.created_at;

-- Step 2: Add unique constraints for upsert support
ALTER TABLE acuvital_synthetic_population_data 
  ADD CONSTRAINT acuvital_synthetic_population_data_run_batch_unique 
  UNIQUE (run_id, batch_index);

ALTER TABLE acuvital_synthetic_ecg_data 
  ADD CONSTRAINT acuvital_synthetic_ecg_data_run_batch_unique 
  UNIQUE (run_id, batch_index);

ALTER TABLE acuvital_synthetic_rppg_data 
  ADD CONSTRAINT acuvital_synthetic_rppg_data_run_batch_unique 
  UNIQUE (run_id, batch_index);

ALTER TABLE acuvital_synthetic_bp_data 
  ADD CONSTRAINT acuvital_synthetic_bp_data_run_batch_unique 
  UNIQUE (run_id, batch_index);

ALTER TABLE acuvital_synthetic_circadian_data 
  ADD CONSTRAINT acuvital_synthetic_circadian_data_run_batch_unique 
  UNIQUE (run_id, batch_index);