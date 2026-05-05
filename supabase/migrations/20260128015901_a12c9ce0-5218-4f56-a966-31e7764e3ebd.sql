-- Suppress the extreme deviation artifact scan from the earlier bug
UPDATE acuvital_outputs 
SET is_suppressed = true, 
    suppression_reason = 'Extreme deviation artifact - exceeded physiological limits (EDG)'
WHERE scan_id = 'f49ea174-0378-40a4-94bb-d46516485d72';